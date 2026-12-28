"use client"

import { UserX } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { expireManualAssignment } from "@/lib/api/manual-assignment-client"

export function EndAssignmentButton({
  orderId,
  redirectTo = "/operator/dispatch",
}: {
  orderId: number | string
  redirectTo?: string
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [sure, setSure] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function submit() {
    if (!sure || busy) return
    setBusy(true)
    setError("")
    try {
      await expireManualAssignment(orderId)
      setOpen(false)
      router.push(redirectTo)
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thực hiện được.")
      setBusy(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => { setOpen(true); setSure(false); setError("") }}
        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-red-600 hover:bg-red-50"
      >
        <UserX className="size-4" aria-hidden /> Kết thúc điều phối, không tìm được thợ
      </button>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-base font-bold text-slate-900">Kết thúc điều phối thủ công?</h2>
            <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-800">
              Đơn sẽ chuyển sang trạng thái &ldquo;Không tìm được thợ&rdquo; và không mời thêm thợ được nữa. Thao tác này
              không hoàn tác được.
            </p>
            <label className="mt-4 flex items-start gap-2 text-[13px] text-slate-700">
              <input
                type="checkbox"
                checked={sure}
                onChange={(e) => setSure(e.target.checked)}
                className="mt-0.5"
              />
              Tôi đã liên hệ và xác nhận không có thợ nào nhận được đơn này.
            </label>
            {error && <p className="mt-3 text-[13px] text-red-600">{error}</p>}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={busy}
                className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Giữ đơn
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={!sure || busy}
                className="rounded-lg bg-red-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? "Đang xử lý…" : "Xác nhận kết thúc"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}