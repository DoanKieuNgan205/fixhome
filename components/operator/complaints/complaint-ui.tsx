// components/operator/complaints/complaint-ui.tsx
// Thành phần hiển thị dùng chung cho khiếu nại.
import type { ReactNode } from "react"
import { Avatar, TONE } from "../support/support-ui"
import { TYPE_LABEL, type Complaint, type ComplaintType, type Party, type Tone } from "@/lib/operator/complaint-types"

export { Avatar, TONE }

const TYPE_TONE: Record<ComplaintType, Tone> = {
  wrong_quote: "purple", dispute: "blue", attitude: "orange", unreasonable_cost: "purple", quality: "red", other: "gray",
}
export function TypeChip({ type }: { type: ComplaintType }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[TYPE_TONE[type]].chip}`}>{TYPE_LABEL[type]}</span>
}

export function RoleBadge({ p }: { p: Party }) {
  return p.role === "customer"
    ? <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-600">Khách</span>
    : <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[11px] font-semibold text-orange-600">KTV {p.refId}</span>
}

export function StatusBadge({ c, meId }: { c: Complaint; meId: string }) {
  if (c.status === "resolved") {
    return <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"><i className="size-1.5 rounded-full bg-emerald-500" />Đã giải quyết</span>
  }
  if (c.status === "new") {
    return <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-600"><i className="size-1.5 rounded-full bg-orange-500" />Chưa xử lý</span>
  }
  if (c.assignee && c.assignee.id !== meId) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 py-0.5 pl-0.5 pr-2.5 text-xs font-semibold text-slate-600">
        <Avatar name={c.assignee.name} size="sm" />{c.assignee.short} đang giữ
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-2">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700"><i className="size-1.5 rounded-full bg-blue-500" />Đang xử lý</span>
      <span className="text-xs text-muted">(Tôi)</span>
    </span>
  )
}

export function Card({ icon, title, right, children, className = "" }: { icon: ReactNode; title: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-white p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-bold text-ink"><span className="text-orange-500">{icon}</span>{title}</h2>
        {right}
      </div>
      {children}
    </section>
  )
}