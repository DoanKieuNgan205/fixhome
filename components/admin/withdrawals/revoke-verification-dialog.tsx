"use client"

import { useState } from "react"
import { AlertTriangle, Trash2 } from "lucide-react"
import { Modal } from "./withdrawal-ui"

export const REVOKE_MIN = 10
export const REVOKE_MAX = 500

/**
 * Hộp thoại "Thu hồi xác thực tài khoản?" (màn Xác thực tài khoản ngân hàng).
 * Component độc lập: màn cha truyền KTV và hàm onConfirm(reason) gọi API.
 */
export function RevokeVerificationDialog({
  ktvName, ktvId, busy = false, onClose, onConfirm,
}: {
  ktvName: string
  ktvId: number
  busy?: boolean
  onClose: () => void
  onConfirm: (reason: string) => void
}) {
  const [reason, setReason] = useState("")
  const trimmed = reason.trim()
  const valid = trimmed.length >= REVOKE_MIN

  return (
    <Modal title="Thu hồi xác thực tài khoản?" onClose={onClose}>
      <p className="text-sm text-slate-600">
        Bạn đang yêu cầu hủy bỏ xác thực tài khoản ngân hàng của{" "}
        <b className="text-slate-900">{ktvName} (KTV #{ktvId})</b>
      </p>

      <div className="mt-3 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
        <span>
          <b>Cảnh báo:</b> Tài khoản sẽ không còn đủ điều kiện tạo yêu cầu rút thu nhập cho đến khi được kiểm tra lại.
        </span>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="revoke-reason" className="font-semibold text-slate-800">
            Lý do thu hồi <span className="text-red-600">*</span>
          </label>
          <span className="font-mono text-slate-400">{reason.length}/{REVOKE_MAX}</span>
        </div>
        <textarea
          id="revoke-reason"
          value={reason}
          maxLength={REVOKE_MAX}
          onChange={(e) => setReason(e.target.value)}
          rows={4}
          placeholder="Nhập lý do thu hồi (tối thiểu 10 ký tự)…"
          className="mt-1 w-full resize-none rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-red-400"
        />
        {reason.length > 0 && !valid && (
          <p className="mt-1 text-xs text-red-600">Lý do cần ít nhất {REVOKE_MIN} ký tự.</p>
        )}
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onClose} className="h-10 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
          Hủy bỏ
        </button>
        <button
          type="button"
          disabled={!valid || busy}
          onClick={() => onConfirm(trimmed)}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
        >
          <Trash2 className="size-4" /> {busy ? "Đang xử lý…" : "Xác nhận thu hồi"}
        </button>
      </div>
    </Modal>
  )
}