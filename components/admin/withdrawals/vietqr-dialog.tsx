"use client"

import { useState } from "react"
import { AlertTriangle, Check, Copy, Info } from "lucide-react"
import { fmtVnd, type Withdrawal } from "@/lib/admin/withdrawals"
import { Modal } from "./withdrawal-ui"

export function VietQrDialog({
  w, qrUrl, busy, onClose, onConfirm,
}: { w: Withdrawal; qrUrl: string; busy: boolean; onClose: () => void; onConfirm: () => void }) {
  const [copied, setCopied] = useState(false)
  const content = w.transferContent ?? ""

  async function copy() {
    if (!content) return
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* trình duyệt chặn clipboard: bỏ qua */
    }
  }

  return (
    <Modal title="Chuyển khoản qua VietQR" onClose={onClose} width="max-w-2xl">
      <div className="grid gap-6 sm:grid-cols-[250px_1fr]">
        <div>
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrUrl} alt="Mã VietQR chuyển khoản" className="aspect-square w-full object-contain" />
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-500">Quét bằng ứng dụng ngân hàng bất kỳ</p>
        </div>

        <div className="space-y-4">
          <div className="rounded-xl bg-gradient-to-br from-orange-50 to-white p-4 ring-1 ring-orange-100">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Số tiền chuyển</p>
            <p className="text-3xl font-extrabold tracking-tight text-orange-600">{fmtVnd(w.amount)}</p>
          </div>

          <dl className="divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
            <Row k="Ngân hàng thụ hưởng" v={w.bank} />
            <Row k="Tài khoản nhận" v={w.accountMasked} mono />
            <Row k="Mã yêu cầu" v={`#${w.code}`} />
          </dl>

          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">Nội dung chuyển khoản</p>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-orange-200 bg-orange-50/60 px-3 py-2.5">
              <span className="break-all font-mono text-sm font-bold text-orange-800">{content || "Đang cập nhật…"}</span>
              <button
                type="button"
                onClick={() => void copy()}
                disabled={!content}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-orange-600 transition hover:bg-orange-50 disabled:opacity-50"
              >
                {copied ? <><Check className="size-3.5" />Đã chép</> : <><Copy className="size-3.5" />Sao chép</>}
              </button>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-5 flex gap-2.5 rounded-xl border border-blue-100 bg-blue-50 p-3.5 text-xs leading-relaxed text-blue-900">
        <Info className="mt-0.5 size-4 shrink-0 text-blue-500" />
        Quét mã bằng ứng dụng ngân hàng, kiểm tra lại người nhận, số tiền và nội dung rồi mới chuyển.
        Chỉ bấm “Tôi đã chuyển khoản” sau khi ứng dụng báo chuyển thành công và bạn đã kiểm tra giao dịch thực tế.
      </p>

      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={busy} className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
          Đóng
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onConfirm}
          className="h-11 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-50"
        >
          {busy ? "Đang xử lý…" : "Tôi đã chuyển khoản"}
        </button>
      </div>
    </Modal>
  )
}

export function QrErrorDialog({
  w, code, message, onClose, onReload,
}: { w: Withdrawal; code: string; message: string; onClose: () => void; onReload: () => void }) {
  return (
    <Modal title="Không thể tạo mã VietQR" onClose={onClose}>
      <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <AlertTriangle className="mt-0.5 size-5 shrink-0" />
        <div>
          <div className="font-mono text-xs font-bold">{code}</div>
          <p className="mt-1 leading-relaxed">{message}</p>
        </div>
      </div>
      <dl className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 text-sm">
        <Row k="KTV" v={`#${w.ktvId}`} />
        <Row k="Ngân hàng" v={`${w.bank} ${w.accountMasked}`} />
        <Row k="Số tiền" v={fmtVnd(w.amount)} strong />
      </dl>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Đóng</button>
        <button type="button" onClick={onReload} className="h-11 rounded-xl bg-orange-500 px-5 text-sm font-semibold text-white transition hover:bg-orange-600">Tải lại chi tiết</button>
      </div>
    </Modal>
  )
}

function Row({ k, v, strong, mono }: { k: string; v: string; strong?: boolean; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-2.5">
      <dt className="text-slate-500">{k}</dt>
      <dd className={`text-right ${strong ? "font-bold text-slate-900" : "font-semibold text-slate-800"} ${mono ? "font-mono" : ""}`}>{v}</dd>
    </div>
  )
}