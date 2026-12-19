"use client"

import { useEffect, type ReactNode } from "react"
import { Bot, Droplets, Package, X } from "lucide-react"
import type { DeviceStatus } from "@/lib/api/new-device-client"

export const fieldCls =
  "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 disabled:bg-slate-50 disabled:text-slate-400"
export const labelCls = "mb-1 block text-xs font-semibold text-slate-600"

const p2 = (n: number) => String(n).padStart(2, "0")
export const hm = (t: number) => {
  const d = new Date(t)
  return `${p2(d.getHours())}:${p2(d.getMinutes())}`
}
export function sentAtLabel(t: number) {
  const d = new Date(t)
  const same = d.toDateString() === new Date().toDateString()
  return `${hm(t)} · ${same ? "hôm nay" : `${p2(d.getDate())}/${p2(d.getMonth() + 1)}`}`
}
export const fmtDateTime = (t: number) => {
  const d = new Date(t)
  return `${hm(t)} · ${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`
}
export function timeAgo(t: number) {
  const m = Math.max(0, Math.floor((Date.now() - t) / 60000))
  if (m < 1) return "Vừa xong"
  if (m < 60) return `${m} phút trước`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} giờ trước`
  return `${Math.floor(h / 24)} ngày trước`
}
export const timeTypeLabel = (t: string) => {
  const u = t.toUpperCase()
  if (u === "NOW" || u === "ASAP") return "Càng sớm càng tốt"
  if (u.includes("SCHEDUL")) return "Hẹn giờ"
  return t || "—"
}
export const waitedHours = (t: number) => Math.floor((Date.now() - t) / 3600000)

export function DeviceIcon({ type, className = "size-4" }: { type: string; className?: string }) {
  const t = type.toLowerCase()
  if (t.includes("lọc nước")) return <Droplets className={className} />
  if (t.includes("robot")) return <Bot className={className} />
  return <Package className={className} />
}

const TONES = ["bg-orange-100 text-orange-700", "bg-emerald-100 text-emerald-700", "bg-blue-100 text-blue-700", "bg-violet-100 text-violet-700"]
export function Avatar({ name, size = "size-8" }: { name: string; size?: string }) {
  const tone = TONES[(name.codePointAt(0) ?? 0) % TONES.length]
  const initial = name.trim().split(/\s+/).pop()?.[0]?.toUpperCase() ?? "?"
  return <span className={`grid ${size} shrink-0 place-items-center rounded-full text-xs font-bold ${tone}`}>{initial}</span>
}

const PILL: Record<DeviceStatus, { label: string; cls: string }> = {
  pending: { label: "Chờ duyệt", cls: "bg-orange-50 text-orange-600 ring-orange-200" },
  approved: { label: "Đã duyệt", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  rejected: { label: "Đã từ chối", cls: "bg-red-50 text-red-600 ring-red-200" },
}
export function StatusPill({ status }: { status: DeviceStatus }) {
  const p = PILL[status]
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${p.cls}`}>{p.label}</span>
}


export function Modal({ onClose, locked, children, label }: { onClose: () => void; locked?: boolean; children: ReactNode; label: string }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape" && !locked) onClose() }
    window.addEventListener("keydown", h)
    return () => window.removeEventListener("keydown", h)
  }, [onClose, locked])
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-900/40 p-4" onClick={() => !locked && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()} className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <button type="button" onClick={onClose} disabled={locked} aria-label="Đóng" className="absolute right-3 top-3 rounded-md p-1 text-slate-400 hover:bg-slate-100">
          <X className="size-4" />
        </button>
        {children}
      </div>
    </div>
  )
}