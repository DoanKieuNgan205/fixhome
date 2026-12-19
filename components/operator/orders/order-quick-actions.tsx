"use client"

import { useEffect, useState, type ReactNode } from "react"
import { CheckCircle2, FileCheck2, X } from "lucide-react"
import {
  actionErrorMessage, approveQuoteChange, canConfirmCompletion, confirmCompletion,
} from "@/lib/api/repair-order-actions-client"
import { formatVnd, type Order } from "@/lib/operator/order-types"

function Dialog({ title, onClose, locked, children }: { title: string; onClose: () => void; locked: boolean; children: ReactNode }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape" && !locked) onClose() }
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [onClose, locked])
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-900/40 p-4" onClick={() => !locked && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <button type="button" onClick={onClose} disabled={locked} aria-label="Đóng" className="absolute right-3 top-3 rounded-md p-1 text-slate-400 hover:bg-slate-100"><X className="size-4" /></button>
        <h2 className="pr-6 text-lg font-bold text-slate-900">{title}</h2>
        {children}
      </div>
    </div>
  )
}

function Footer({ onClose, pending, disabled, label, pendingLabel, onSubmit, error }: {
  onClose: () => void; pending: boolean; disabled: boolean; label: string; pendingLabel: string; onSubmit: () => void; error: string
}) {
  return (
    <>
      {error && <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={onClose} disabled={pending} className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Quay lại</button>
        <button type="button" onClick={onSubmit} disabled={disabled || pending} className="h-11 rounded-xl bg-orange-500 px-5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50">
          {pending ? pendingLabel : label}
        </button>
      </div>
    </>
  )
}

/* ---------- Nghiệm thu thay khách ---------- */
function CompleteDialog({ order, onClose, onDone }: { order: Order; onClose: () => void; onDone: (m: string) => void }) {
  const [checked, setChecked] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")

  async function submit() {
    setPending(true)
    setError("")
    try {
      await confirmCompletion(order.id)
      onDone(`Đã nghiệm thu đơn #${order.code} thay khách`)
    } catch (e) {
      setError(actionErrorMessage(e))
      setPending(false)
    }
  }

  return (
    <Dialog title="Nghiệm thu thay khách?" onClose={onClose} locked={pending}>
      <dl className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/60 text-sm">
        <div className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-slate-500">Đơn</dt><dd className="font-semibold text-slate-900">#{order.code}</dd></div>
        <div className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-slate-500">Khách hàng</dt><dd className="font-semibold text-slate-900">{order.customer}</dd></div>
        <div className="flex justify-between gap-4 px-4 py-2.5"><dt className="text-slate-500">Số tiền</dt><dd className="font-bold text-orange-600">{formatVnd(order.price)}</dd></div>
      </dl>
      <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
        Đơn sẽ chuyển sang hoàn thành và không thể hoàn tác từ giao diện. Chỉ nghiệm thu khi khách đã xác nhận công việc xong.
      </p>
      <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-0.5 accent-orange-500" />
        Khách đã xác nhận công việc hoàn tất
      </label>
      <Footer onClose={onClose} pending={pending} disabled={!checked} label="Xác nhận nghiệm thu" pendingLabel="Đang xử lý…" onSubmit={() => void submit()} error={error} />
    </Dialog>
  )
}

/* ---------- Duyệt thay đổi báo giá thay khách ---------- */
function QuoteChangeDialog({ order, revision, onClose, onDone }: { order: Order; revision: number; onClose: () => void; onDone: (m: string) => void }) {
  const [checked, setChecked] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState("")

  async function submit() {
    setPending(true)
    setError("")
    try {
      await approveQuoteChange(order.id, revision)
      onDone(`Đã duyệt thay đổi báo giá đơn #${order.code} thay khách`)
    } catch (e) {
      setError(actionErrorMessage(e))
      setPending(false)
    }
  }

  return (
    <Dialog title="Duyệt thay đổi báo giá thay khách?" onClose={onClose} locked={pending}>
      <p className="mt-3 text-sm text-slate-600">Đơn <b>#{order.code}</b> · phiên bản báo giá <b>{revision}</b></p>
      <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
        KTV đã đổi báo giá. Duyệt thay khách nghĩa là khách chấp nhận mức giá mới. Thao tác không thể hoàn tác từ giao diện.
      </p>
      <label className="mt-3 flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-0.5 accent-orange-500" />
        Khách đã đồng ý với báo giá mới
      </label>
      <Footer onClose={onClose} pending={pending} disabled={!checked} label="Xác nhận duyệt" pendingLabel="Đang xử lý…" onSubmit={() => void submit()} error={error} />
    </Dialog>
  )
}

/* ---------- Thanh nút ---------- */
export function OrderQuickActions({ order, quoteChange, onDone }: {
  order: Order
  /** Chỉ truyền khi đơn đang có thay đổi báo giá chờ duyệt */
  quoteChange?: { revision: number } | null
  onDone: (message: string) => void
}) {
  const [dlg, setDlg] = useState<null | "complete" | "quote">(null)
  const showComplete = canConfirmCompletion(order.statusRaw)
  const showQuote = !!quoteChange
  if (!showComplete && !showQuote) return null

  const done = (m: string) => { setDlg(null); onDone(m) }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {showQuote && (
          <button type="button" onClick={() => setDlg("quote")} className="inline-flex h-10 items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-4 text-sm font-semibold text-orange-700 hover:bg-orange-100">
            <FileCheck2 className="size-4" /> Duyệt đổi báo giá thay khách
          </button>
        )}
        {showComplete && (
          <button type="button" onClick={() => setDlg("complete")} className="inline-flex h-10 items-center gap-2 rounded-xl bg-orange-500 px-4 text-sm font-semibold text-white shadow-sm shadow-orange-500/20 hover:bg-orange-600">
            <CheckCircle2 className="size-4" /> Nghiệm thu thay khách
          </button>
        )}
      </div>
      {dlg === "complete" && <CompleteDialog order={order} onClose={() => setDlg(null)} onDone={done} />}
      {dlg === "quote" && quoteChange && <QuoteChangeDialog order={order} revision={quoteChange.revision} onClose={() => setDlg(null)} onDone={done} />}
    </>
  )
}