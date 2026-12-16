"use client"

import type { ReactNode } from "react"
import { Star, UserRound, Wrench } from "lucide-react"

export function Stars({ value, size = "size-3.5" }: { value: number; size?: string }) {
  const v = Math.max(0, Math.min(5, Math.round(value)))
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${v} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${size} ${n <= v ? "fill-amber-400 text-amber-400" : "fill-slate-100 text-slate-300"}`} />
      ))}
    </span>
  )
}

/** Ô điểm: xanh khi 4-5 sao, vàng khi 3 sao, đỏ khi 1-2 sao */
export function RatingBadge({ value, big = false }: { value: number; big?: boolean }) {
  const tone =
    value >= 4 ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
    : value === 3 ? "bg-amber-50 text-amber-700 ring-amber-100"
    : "bg-red-50 text-red-600 ring-red-100"
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-xl font-bold ring-1 ring-inset ${tone} ${big ? "size-16 text-3xl" : "size-10 text-base"}`}>
      {value}
    </span>
  )
}

const STATUS: Record<string, { label: string; cls: string }> = {
  VISIBLE: { label: "Hiển thị", cls: "bg-emerald-50 text-emerald-700" },
}

export function StatusChip({ raw }: { raw: string }) {
  const s = STATUS[raw]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${s?.cls ?? "bg-field text-body"}`}>
      <i className="size-1.5 rounded-full bg-current opacity-70" />
      {s?.label ?? (raw || "—")}
    </span>
  )
}

export function PersonChip({ kind, id }: { kind: "customer" | "technician"; id: number }) {
  const customer = kind === "customer"
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`flex size-7 items-center justify-center rounded-full ${customer ? "bg-blue-50 text-blue-600" : "bg-orange-50 text-orange-600"}`}>
        {customer ? <UserRound className="size-3.5" /> : <Wrench className="size-3.5" />}
      </span>
      <span className="leading-tight">
        <span className="block text-[11px] text-muted">{customer ? "Khách hàng" : "Kỹ thuật viên"}</span>
        <span className="block text-xs font-semibold text-ink">#{id}</span>
      </span>
    </span>
  )
}

export function StatCard({ icon, label, value, hint, tone }: { icon: ReactNode; label: string; value: string; hint?: string; tone: string }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-line bg-white p-4 shadow-sm">
      <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tone}`}>{icon}</span>
      <div className="min-w-0">
        <div className="text-2xl font-bold leading-none text-ink">{value}</div>
        <div className="mt-1.5 text-xs font-medium text-body">{label}</div>
        {hint && <div className="text-[11px] text-muted">{hint}</div>}
      </div>
    </div>
  )
}

export function fmtTime(iso: string): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "—"
  const p = (x: number) => String(x).padStart(2, "0")
  return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`
}

export function reviewError(e: string): string {
  if (e === "NOT_FOUND") return "Không tìm thấy đánh giá."
  if (e === "NETWORK") return "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại."
  return "Máy chủ đang bận hoặc vừa khởi động lại, hãy thử lại sau ít giây."
}