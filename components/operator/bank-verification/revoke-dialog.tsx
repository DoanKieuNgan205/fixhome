"use client"

import { useState } from "react"
import { ShieldAlert, TriangleAlert } from "lucide-react"
import { bankErrorMessage, revokeAccount, type PendingAccount } from "@/lib/api/bank-verification-client"

const PRESETS = ["Thông tin tài khoản cần kiểm tra lại", "Nghi ngờ sai chủ tài khoản", "KTV yêu cầu đổi tài khoản"]

export function RevokeDialog({
  account, onClose, onRevoked,
}: { account: PendingAccount; onClose: () => void; onRevoked: () => void }) {
  const [reason, setReason] = useState("")
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")
  const valid = reason.trim().length > 0 && reason.length <= 500 && !pending

  async function submit() {
    if (!valid) return
    setPending(true)
    setError("")
    try {
      const r = await revokeAccount(account.technicianId, account.id, reason.trim())
      if (r.verified) setError("Tài khoản vẫn đang ở trạng thái đã xác thực. Hãy tải lại danh sách để kiểm tra.")
      else onRevoked()
    } catch (e) {
      setError(bankErrorMessage(e))
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => !pending && onClose()}>
      <div role="dialog" aria-label="Thu hồi xác thực" className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto grid size-11 place-items-center rounded-full bg-red-50 text-red-500"><ShieldAlert className="size-5" /></div>
        <h3 className="mt-3 text-center font-bold text-slate-900">Thu hồi xác thực tài khoản {account.maskedAccount}?</h3>

        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          Tài khoản sẽ không còn đủ điều kiện tạo yêu cầu rút tiền. Hệ thống kiểm tra lại khi xử lý rút và khi tạo mã VietQR.
        </p>

        <label htmlFor="rv-reason" className="mt-3 block text-xs font-semibold text-slate-600">Lý do thu hồi <span className="text-red-500">*</span></label>
        <textarea
          id="rv-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value.slice(0, 500))}
          rows={3}
          placeholder="Nhập lý do thu hồi xác thực…"
          className="mt-1 w-full resize-none rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-red-400"
        />
        <div className="text-right text-[11px] text-slate-400">{reason.length}/500</div>
        <div className="mt-1 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p} type="button" onClick={() => setReason(p)} className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 hover:bg-blue-100">{p}</button>
          ))}
        </div>

        <p className="mt-3 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
          <TriangleAlert className="size-4 shrink-0" /> Nếu KTV đang có yêu cầu rút chờ xử lý thì yêu cầu đó có thể bị ảnh hưởng.
        </p>

        {error && <p role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-600">{error}</p>}

        <div className="mt-4 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={pending} className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700">Quay lại</button>
          <button type="button" onClick={() => void submit()} disabled={!valid} className="h-10 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-50">
            {pending ? "Đang thu hồi…" : "Xác nhận thu hồi"}
          </button>
        </div>
      </div>
    </div>
  )
}