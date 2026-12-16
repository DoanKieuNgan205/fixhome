"use client"

import { useEffect, type ReactNode } from "react"
import { X } from "lucide-react"
import type { Stage } from "@/lib/api/warranty-client"

const parts = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  Object.fromEntries(
    new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hourCycle: "h23", ...opts })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  )

export function fmtDateTime(iso: string | null) {
  if (!iso || Number.isNaN(new Date(iso).getTime())) return "—"
  const p = parts(iso, { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" })
  return `${p.hour}:${p.minute} ${p.day}/${p.month}/${p.year}`
}

export function fmtDate(iso: string | null) {
  if (!iso || Number.isNaN(new Date(iso).getTime())) return "—"
  const p = parts(iso, { day: "2-digit", month: "2-digit", year: "numeric" })
  return `${p.day}/${p.month}/${p.year}`
}

export const money = (n: number | null) =>
  n === null ? "—" : `${new Intl.NumberFormat("vi-VN").format(n)}đ`

/** "15 phút trước", "2 giờ trước", "3 ngày trước" và cờ chờ lâu (từ 24 giờ). */
export function waitLabel(iso: string | null) {
  const t = iso ? new Date(iso).getTime() : NaN
  if (Number.isNaN(t)) return { text: "—", late: false }
  const mins = Math.max(0, Math.floor((Date.now() - t) / 60_000))
  if (mins < 60) return { text: `${Math.max(1, mins)} phút trước`, late: false }
  if (mins < 1440) return { text: `${Math.floor(mins / 60)} giờ trước`, late: false }
  return { text: `${Math.floor(mins / 1440)} ngày trước`, late: true }
}

const STAGE: Record<Stage, { label: string; cls: string; dot: string }> = {
  waiting: { label: "Chờ phân công", cls: "bg-orange-50 text-orange-700 ring-orange-200", dot: "bg-orange-500" },
  processing: { label: "Đang xử lý", cls: "bg-blue-50 text-blue-700 ring-blue-200", dot: "bg-blue-500" },
  done: { label: "Hoàn tất", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-500" },
  cancelled: { label: "Đã hủy", cls: "bg-slate-100 text-slate-600 ring-slate-200", dot: "bg-slate-400" },
  other: { label: "Khác", cls: "bg-slate-100 text-slate-600 ring-slate-200", dot: "bg-slate-400" },
}

export function StagePill({ stage, raw }: { stage: Stage; raw?: string }) {
  const s = STAGE[stage]
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${s.cls}`}>
      <span className={`size-1.5 rounded-full ${s.dot}`} />
      {stage === "other" && raw ? raw : s.label}
    </span>
  )
}

export function DaysPill({ days }: { days: number | null }) {
  if (days === null) return <span className="text-xs text-slate-400">—</span>
  const [label, cls] =
    days <= 0 ? ["Đã hết hạn", "bg-red-50 text-red-700 ring-red-200"]
    : days <= 7 ? [`Còn ${days} ngày`, "bg-amber-50 text-amber-700 ring-amber-200"]
    : [`Còn ${days} ngày`, "bg-emerald-50 text-emerald-700 ring-emerald-200"]
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${cls}`}>{label}</span>
}

const TONES = ["bg-orange-100 text-orange-700", "bg-blue-100 text-blue-700", "bg-emerald-100 text-emerald-700", "bg-violet-100 text-violet-700", "bg-rose-100 text-rose-700"]

export function Avatar({ name, size = 32 }: { name: string | null; size?: number }) {
  const isId = !!name && /^\d+$/.test(name)
  const label = isId ? name!.slice(-2) : name?.trim().split(/\s+/).pop()?.[0]?.toUpperCase() ?? "#"
  const tone = TONES[(label.charCodeAt(0) || 0) % TONES.length]
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${tone}`} style={{ width: size, height: size, fontSize: Math.max(11, size * 0.38) }} aria-hidden>
      {label}
    </span>
  )
}

export function Modal({
  title, onClose, children, width = "max-w-md", locked,
}: { title: string; onClose: () => void; children: ReactNode; width?: string; locked?: boolean }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && !locked && onClose()
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [onClose, locked])
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && !locked && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`max-h-[92vh] w-full ${width} overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-black/5`}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} disabled={locked} aria-label="Đóng" className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
            <X className="size-5" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  )
}

export const fieldCls = "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
export const labelCls = "mb-1 block text-xs font-semibold text-slate-600"