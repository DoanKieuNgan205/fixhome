"use client"

import { useState } from "react"
import { AlertTriangle, Info } from "lucide-react"
import { DeviceApiError, approveRequest, rejectRequest, type DeviceRequest } from "@/lib/api/new-device-client"
import { Modal, fieldCls, labelCls } from "./device-ui"

const REJECT_REASONS = [
  "Thông tin thiết bị không đầy đủ",
  "Thiết bị không thuộc phạm vi dịch vụ",
  "Không xác định được thiết bị",
  "Trùng với thiết bị đã có",
  "Khác",
]

const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Có lỗi xảy ra, vui lòng thử lại.")
const isConflict = (e: unknown) => e instanceof DeviceApiError && e.status === 409

function ErrorBox({ message }: { message: string }) {
  return message ? <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{message}</p> : null
}

/* ---------------- Xác nhận duyệt ---------------- */
export function ApproveDialog({ req, onClose, onDone, onConflict }: {
  req: DeviceRequest; onClose: () => void; onDone: (orderCode?: string) => void; onConflict: () => void
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")

  async function submit() {
    if (pending) return
    setPending(true)
    setError("")
    try {
      const r = await approveRequest(req.id)
      onDone(r.orderCode)
    } catch (e) {
      if (isConflict(e)) { onConflict(); return }
      setError(errMsg(e))
      setPending(false)
    }
  }

  return (
    <Modal label="Duyệt thiết bị" onClose={onClose} locked={pending}>
      <h2 className="text-lg font-bold text-slate-900">Duyệt thiết bị &lsquo;{req.deviceName}&rsquo;?</h2>
      <p className="mt-2 flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs text-blue-900">
        <Info className="mt-0.5 size-4 shrink-0 text-blue-500" />
        Thiết bị được thêm vào danh mục, hệ thống tạo đơn và bắt đầu tìm thợ cho khách. Thao tác này không thể hoàn tác.
      </p>
      <ErrorBox message={error} />
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={pending} className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Quay lại</button>
        <button type="button" onClick={() => void submit()} disabled={pending} className="h-11 rounded-xl bg-orange-500 px-5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">
          {pending ? "Đang xử lý…" : "Xác nhận duyệt"}
        </button>
      </div>
    </Modal>
  )
}

/* ---------------- Từ chối ---------------- */
export function RejectDialog({ req, onClose, onDone, onConflict }: {
  req: DeviceRequest; onClose: () => void; onDone: () => void; onConflict: () => void
}) {
  const [reason, setReason] = useState("")
  const [note, setNote] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")

  async function submit() {
    if (!reason || pending) return
    setPending(true)
    setError("")
    try {
      // Backend chỉ có một trường reason: gộp lý do đã chọn với ghi chú
      await rejectRequest(req.id, [reason, note.trim()].filter(Boolean).join(": "))
      onDone()
    } catch (e) {
      if (isConflict(e)) { onConflict(); return }
      setError(errMsg(e))
      setPending(false)
    }
  }

  return (
    <Modal label="Từ chối thiết bị" onClose={onClose} locked={pending}>
      <div className="mx-auto grid size-12 place-items-center rounded-full bg-red-50 text-red-500"><AlertTriangle className="size-6" /></div>
      <h2 className="mt-3 text-center text-lg font-bold text-slate-900">Từ chối thiết bị &lsquo;{req.deviceName}&rsquo;?</h2>

      <div className="mt-4 space-y-3">
        <div>
          <label className={labelCls} htmlFor="rj-reason">Lý do từ chối *</label>
          <select id="rj-reason" value={reason} onChange={(e) => setReason(e.target.value)} className={fieldCls}>
            <option value="">— Chọn lý do từ chối —</option>
            {REJECT_REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls} htmlFor="rj-note">Ghi chú</label>
          <textarea id="rj-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={800} placeholder="Nhập ghi chú thêm (nếu có)…"
            className="w-full resize-none rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100" />
        </div>
        <p className="flex items-start gap-2 rounded-xl border border-orange-200 bg-orange-50 p-3 text-xs text-orange-800">
          <Info className="mt-0.5 size-4 shrink-0" /> Yêu cầu sẽ chuyển sang trạng thái bị từ chối. Thao tác này không thể hoàn tác.
        </p>
      </div>

      <ErrorBox message={error} />
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={pending} className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Quay lại</button>
        <button type="button" onClick={() => void submit()} disabled={!reason || pending} className="h-11 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
          {pending ? "Đang xử lý…" : "Xác nhận từ chối"}
        </button>
      </div>
    </Modal>
  )
}