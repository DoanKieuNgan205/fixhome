"use client"

import { useEffect, type ReactNode } from "react"
import { X } from "lucide-react"
import { STATUS_LABEL, type WithdrawalStatus } from "@/lib/admin/withdrawals"

// Nhãn cho các trạng thái gốc của backend chưa có trong luồng chính
const RAW_LABEL: Record<string, string> = { PROCESSING: "Đang xử lý" }

const PILL: Record<WithdrawalStatus, { cls: string; dot: string }> = {
  pending_admin: { cls: "bg-amber-50 text-amber-700 ring-amber-200", dot: "bg-amber-500" },
  awaiting_transfer: { cls: "bg-blue-50 text-blue-700 ring-blue-200", dot: "bg-blue-500" },
  completed: { cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-500" },
  other: { cls: "bg-slate-100 text-slate-600 ring-slate-200", dot: "bg-slate-400" },
}

export function StatusPill({ status, raw }: { status: WithdrawalStatus; raw?: string }) {
  const p = PILL[status]
  const label = status === "other" && raw ? (RAW_LABEL[raw] ?? raw) : STATUS_LABEL[status]
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${p.cls}`}>
      <span className={`size-1.5 rounded-full ${p.dot}`} />
      {label}
    </span>
  )
}

// Backend chưa trả tên KTV nên hiện 2 số cuối của mã KTV
export function KtvAvatar({ id, size = 36 }: { id: string; size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-orange-100 to-orange-200 font-bold text-orange-700 ring-2 ring-white"
      style={{ width: size, height: size, fontSize: Math.max(11, size * 0.34) }}
      aria-hidden
    >
      {String(id).slice(-2)}
    </span>
  )
}

const BANK_TONE: Record<string, string> = {
  techcombank: "bg-red-50 text-red-700",
  vietcombank: "bg-emerald-50 text-emerald-700",
  "mb bank": "bg-blue-50 text-blue-700",
  bidv: "bg-sky-50 text-sky-700",
  vietinbank: "bg-indigo-50 text-indigo-700",
  acb: "bg-cyan-50 text-cyan-700",
  vpbank: "bg-green-50 text-green-700",
  tpbank: "bg-violet-50 text-violet-700",
  sacombank: "bg-blue-50 text-blue-700",
  agribank: "bg-rose-50 text-rose-700",
}

export function BankChip({ bank }: { bank: string }) {
  const tone = BANK_TONE[bank.toLowerCase()] ?? "bg-slate-100 text-slate-700"
  return <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${tone}`}>{bank}</span>
}

export function Modal({
  title, onClose, children, width = "max-w-md",
}: { title: string; onClose: () => void; children: ReactNode; width?: string }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [onClose])
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`max-h-[92vh] w-full ${width} overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-black/5`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
            <X className="size-5" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}