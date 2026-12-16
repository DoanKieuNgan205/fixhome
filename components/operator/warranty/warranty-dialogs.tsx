"use client"

import { useState } from "react"
import { AlertTriangle, Ban, Info, UserCog, Wallet } from "lucide-react"
import {
  assignWarranty, closeWarranty, confirmPayout, warrantyErrorMessage, type Payout, type Warranty,
} from "@/lib/api/warranty-client"
import { Modal, fieldCls, labelCls, money } from "./warranty-ui"

function ErrorBox({ message }: { message: string }) {
  return message ? <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{message}</p> : null
}

/* ---------------- Phân công KTV thay thế ---------------- */

export function AssignDialog({ w, onClose, onDone }: { w: Warranty; onClose: () => void; onDone: (msg: string) => void }) {
  const [techId, setTechId] = useState("")
  const [note, setNote] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const valid = /^\d+$/.test(techId.trim()) && !pending

  async function submit() {
    if (!valid) return
    setPending(true)
    setError("")
    try {
      await assignWarranty(w.id, { technicianId: techId.trim(), note: note.trim() })
      onDone(`Đã phân công KTV #${techId.trim()} xử lý yêu cầu #${w.code.replace(/^#/, "")}`)
    } catch (e) {
      setError(warrantyErrorMessage(e))
    } finally {
      setPending(false)
    }
  }

  return (
    <Modal title="Phân công KTV xử lý bảo hành" onClose={onClose} locked={pending}>
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm">
        <p className="font-semibold text-slate-900">#{w.code.replace(/^#/, "")}</p>
        <p className="text-slate-600">{w.issue}{w.customerName ? ` · ${w.customerName}` : ""}</p>
      </div>
      {w.originalTechId && (
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <Info className="mt-0.5 size-4 shrink-0" />
          Ưu tiên KTV đơn gốc: {w.originalTechName ?? `KTV #${w.originalTechId}`}. Chỉ chọn KTV khác khi KTV cũ không nhận được.
        </p>
      )}
      <div className="mt-4 space-y-3">
        <div>
          <label className={labelCls} htmlFor="as-tech">Mã KTV thay thế *</label>
          <input id="as-tech" value={techId} onChange={(e) => setTechId(e.target.value)} inputMode="numeric" placeholder="Ví dụ: 7945" className={fieldCls} />
          {/* TODO: thay bằng danh sách KTV gợi ý (theo khoảng cách) khi có API */}
        </div>
        <div>
          <label className={labelCls} htmlFor="as-note">Ghi chú (tùy chọn)</label>
          <input id="as-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Ví dụ: KTV cũ từ chối, phân công thợ gần khu vực khách" className={fieldCls} />
        </div>
        <p className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs text-blue-900">
          <UserCog className="mt-0.5 size-4 shrink-0 text-blue-500" /> KTV thay thế được hệ thống chi trả sau khi bảo hành hoàn tất.
        </p>
      </div>
      <ErrorBox message={error} />
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={pending} className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Hủy</button>
        <button type="button" onClick={() => void submit()} disabled={!valid} className="h-11 rounded-xl bg-orange-500 px-5 text-sm font-semibold text-white shadow-sm shadow-orange-500/20 hover:bg-orange-600 disabled:opacity-50">
          {pending ? "Đang phân công…" : "Xác nhận phân công"}
        </button>
      </div>
    </Modal>
  )
}

/* ---------------- Từ chối / Hủy yêu cầu (POST .../close) ---------------- */

const CONFIG = {
  reject: {
    title: "Từ chối yêu cầu bảo hành?",
    label: "Lý do từ chối",
    options: ["Không thuộc phạm vi bảo hành", "Hết hạn bảo hành", "Không phát hiện lỗi", "Khác"],
    info: "Yêu cầu sẽ chuyển sang trạng thái bị từ chối (REJECTED). Thao tác này không thể hoàn tác từ giao diện.",
    confirm: "Xác nhận từ chối",
    pendingText: "Đang từ chối…",
    btn: "bg-orange-500 hover:bg-orange-600 shadow-orange-500/20",
    placeholder: "Nhập chi tiết lý do từ chối…",
    tone: "border-amber-200 bg-amber-50 text-amber-800",
    icon: "bg-amber-50 text-amber-500",
  },
  cancel: {
    title: "Hủy yêu cầu bảo hành?",
    label: "Lý do hủy",
    options: ["Khách yêu cầu hủy", "Không liên lạc được khách", "Tạo nhầm yêu cầu", "Khác"],
    info: "Yêu cầu sẽ chuyển sang trạng thái đã hủy (CANCELLED). KTV đã được phân công có thể nhận thông báo hủy.",
    confirm: "Xác nhận hủy",
    pendingText: "Đang hủy…",
    btn: "bg-red-600 hover:bg-red-700 shadow-red-600/20",
    placeholder: "Nhập chi tiết lý do hủy yêu cầu…",
    tone: "border-amber-200 bg-amber-50 text-amber-800",
    icon: "bg-red-50 text-red-500",
  },
}

export function ReasonDialog({ mode, w, onClose, onDone }: { mode: "reject" | "cancel"; w: Warranty; onClose: () => void; onDone: (msg: string) => void }) {
  const c = CONFIG[mode]
  const [reason, setReason] = useState("")
  const [note, setNote] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const valid = !!reason && note.trim().length > 0 && !pending
  const code = `#${w.code.replace(/^#/, "")}`

  async function submit() {
    if (!valid) return
    setPending(true)
    setError("")
    try {
      // Backend chỉ có một trường reason: gộp lý do đã chọn với ghi chú
      await closeWarranty(w.id, { mode, reason: [reason, note.trim()].filter(Boolean).join(": ") })
      onDone(mode === "reject" ? `Đã từ chối yêu cầu ${code}` : `Đã hủy yêu cầu ${code}`)
    } catch (e) {
      setError(warrantyErrorMessage(e))
    } finally {
      setPending(false)
    }
  }

  return (
    <Modal title={c.title} onClose={onClose} locked={pending}>
      <div className={`mx-auto grid size-12 place-items-center rounded-full ${c.icon}`}>
        {mode === "reject" ? <Ban className="size-6" /> : <AlertTriangle className="size-6" />}
      </div>
      <p className="mt-3 text-center text-sm text-slate-600">Yêu cầu <b>{code}</b></p>
      <div className="mt-4 space-y-3">
        <div>
          <label className={labelCls} htmlFor="rd-reason">{c.label} *</label>
          <select id="rd-reason" value={reason} onChange={(e) => setReason(e.target.value)} className={fieldCls}>
            <option value="">Chọn {c.label.toLowerCase()}</option>
            {c.options.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls} htmlFor="rd-note">Ghi chú *</label>
          <textarea id="rd-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={800} placeholder={c.placeholder} className="w-full resize-none rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100" />
        </div>
        <p className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${c.tone}`}>
          <Info className="mt-0.5 size-4 shrink-0" /> {c.info}
        </p>
      </div>
      <ErrorBox message={error} />
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={pending} className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Quay lại</button>
        <button type="button" onClick={() => void submit()} disabled={!valid} className={`h-11 rounded-xl px-5 text-sm font-semibold text-white shadow-sm disabled:opacity-50 ${c.btn}`}>
          {pending ? c.pendingText : c.confirm}
        </button>
      </div>
    </Modal>
  )
}

/* ---------------- Ghi nhận đã chuyển khoản (POST .../payout/confirm) ---------------- */

export function PayoutConfirmDialog({ id, payout, onClose, onDone }: { id: string; payout: Payout; onClose: () => void; onDone: (msg: string) => void }) {
  const [reference, setReference] = useState("")
  const [checked, setChecked] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const valid = reference.trim().length > 0 && checked && !pending

  async function submit() {
    if (!valid) return
    setPending(true)
    setError("")
    try {
      await confirmPayout(id, { reference: reference.trim() })
      onDone("Đã ghi nhận chuyển khoản cho KTV")
    } catch (e) {
      setError(warrantyErrorMessage(e))
    } finally {
      setPending(false)
    }
  }

  return (
    <Modal title="Ghi nhận đã chuyển khoản" onClose={onClose} locked={pending}>
      <div className="mx-auto grid size-12 place-items-center rounded-full bg-amber-50 text-amber-500"><Wallet className="size-6" /></div>
      <dl className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/60 text-sm">
        <div className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-slate-500">KTV nhận</dt><dd className="font-semibold text-slate-900">{payout.technicianId ? `KTV #${payout.technicianId}` : "—"}</dd></div>
        <div className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-slate-500">Số tiền</dt><dd className="font-bold text-orange-600">{money(payout.amount)}</dd></div>
      </dl>
      <div className="mt-4">
        <label className={labelCls} htmlFor="po-ref">Mã giao dịch ngân hàng *</label>
        <input id="po-ref" value={reference} onChange={(e) => setReference(e.target.value)} maxLength={100} placeholder="Nhập mã giao dịch…" className={fieldCls} />
      </div>
      <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
        Chỉ ghi nhận sau khi đã chuyển tiền thành công ngoài hệ thống. Thao tác này không thể hoàn tác.
      </p>
      <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-0.5" />
        Tôi đã chuyển đúng số tiền cho đúng tài khoản
      </label>
      <ErrorBox message={error} />
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={pending} className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Quay lại</button>
        <button type="button" onClick={() => void submit()} disabled={!valid} className="h-11 rounded-xl bg-orange-500 px-5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">
          {pending ? "Đang ghi nhận…" : "Xác nhận ghi nhận"}
        </button>
      </div>
    </Modal>
  )
}