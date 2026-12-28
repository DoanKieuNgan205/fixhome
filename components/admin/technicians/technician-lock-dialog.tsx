"use client"

import { Lock, LockOpen, X } from "lucide-react"
import { useEffect, useState } from "react"
import { setTechnicianStatus } from "@/lib/api/technician-status-client"

type Props = {
  id: string
  name: string
  /** true: đang khóa; false: đang mở khóa */
  locking: boolean
  onClose: () => void
  onDone: () => void
}

export function TechnicianLockDialog({ id, name, locking, onClose, onDone }: Props) {
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const valid = reason.trim().length >= 5

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !busy && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [busy, onClose])

  async function submit() {
    if (!valid || busy) return
    setBusy(true)
    setError("")
    try {
      await setTechnicianStatus(id, locking ? "suspended" : "active", reason.trim())
      onDone()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thực hiện được.")
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-full ${
                locking ? "bg-red-50 text-red-500" : "bg-emerald-50 text-emerald-600"
              }`}
            >
              {locking ? <Lock className="size-4" /> : <LockOpen className="size-4" />}
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">
                {locking ? "Khóa tài khoản kỹ thuật viên" : "Mở khóa tài khoản kỹ thuật viên"}
              </h2>
              <p className="mt-0.5 text-xs text-muted">{name}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} disabled={busy} aria-label="Đóng" className="text-muted hover:text-ink">
            <X className="size-4" />
          </button>
        </div>

        <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          {locking
            ? "KTV sẽ không đăng nhập và nhận việc được. Các đơn đang thực hiện cần được chuyển cho KTV khác."
            : "KTV sẽ đăng nhập và nhận việc lại được."}{" "}
          Lý do sẽ được ghi vào nhật ký.
        </p>

        <label className="mt-4 block text-xs font-semibold text-ink">
          Lý do <span className="text-red-500">*</span>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="Nhập lý do (tối thiểu 5 ký tự)"
            className="mt-1.5 w-full resize-none rounded-lg border border-line px-3 py-2 text-sm font-normal text-ink outline-none focus:border-cta focus:ring-2 focus:ring-cta/15"
          />
        </label>

        {error && <p className="mt-3 text-xs text-red-600">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="h-9 rounded-lg border border-line px-4 text-xs font-semibold text-body hover:bg-field disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={!valid || busy}
            className={`h-9 rounded-lg px-4 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50 ${
              locking ? "bg-red-500 hover:bg-red-600" : "bg-emerald-600 hover:bg-emerald-700"
            }`}
          >
            {busy ? "Đang xử lý…" : locking ? "Xác nhận khóa" : "Xác nhận mở khóa"}
          </button>
        </div>
      </div>
    </div>
  )
}