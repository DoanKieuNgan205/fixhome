"use client"

import { ShieldAlert } from "lucide-react"
import { fmtVnd, type Withdrawal } from "@/lib/admin/withdrawals"
import { Modal } from "./withdrawal-ui"

export function ConfirmTransferDialog({
  w, busy, onClose, onConfirm,
}: { w: Withdrawal; busy: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <Modal title="Xác nhận đã chuyển khoản" onClose={() => !busy && onClose()}>
      <div className="mx-auto grid size-12 place-items-center rounded-full bg-amber-50 text-amber-500">
        <ShieldAlert className="size-6" />
      </div>
      <p className="mt-3 text-center text-sm leading-relaxed text-slate-600">
        Xác nhận bạn đã chuyển đúng số tiền cho đúng tài khoản của yêu cầu này.
        Sau khi xác nhận, yêu cầu sẽ được đánh dấu thanh toán thành công và <b>không thể hoàn tác</b>.
      </p>

      <dl className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/60 text-sm">
        <div className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-slate-500">Yêu cầu</dt><dd className="font-semibold text-slate-900">#{w.code}</dd></div>
        <div className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-slate-500">Tài khoản</dt><dd className="font-semibold text-slate-900">{w.bank} {w.accountMasked}</dd></div>
        <div className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-slate-500">Số tiền</dt><dd className="font-bold text-orange-600">{fmtVnd(w.amount)}</dd></div>
      </dl>

      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={busy} className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">
          Quay lại
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="h-11 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:opacity-50"
        >
          {busy ? "Đang xác nhận…" : "Xác nhận"}
        </button>
      </div>
    </Modal>
  )
}