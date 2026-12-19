// components/operator/support/support-ui.tsx
// Các thành phần hiển thị dùng chung: avatar, nhãn người gửi, loại vấn đề, trạng thái, nhãn phụ.
import { AlertTriangle, Bell, CircleHelp, CreditCard, Shield, Smartphone, Wrench } from "lucide-react"
import type { ReactNode } from "react"
import { ISSUE_LABEL, initials, type IssueKey, type Tone, type Ticket } from "@/lib/operator/support-types"

export const TONE: Record<Tone, { chip: string; dot: string }> = {
  blue: { chip: "bg-blue-50 text-blue-700", dot: "bg-blue-500" },
  orange: { chip: "bg-orange-50 text-orange-600", dot: "bg-orange-500" },
  green: { chip: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  amber: { chip: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  purple: { chip: "bg-violet-50 text-violet-700", dot: "bg-violet-500" },
  red: { chip: "bg-red-50 text-red-600", dot: "bg-red-500" },
  gray: { chip: "bg-slate-100 text-slate-600", dot: "bg-slate-400" },
}

const AVATAR = ["bg-blue-100 text-blue-700", "bg-orange-100 text-orange-700", "bg-emerald-100 text-emerald-700", "bg-violet-100 text-violet-700", "bg-rose-100 text-rose-700", "bg-amber-100 text-amber-700"]

export function Avatar({ name, size = "md", className = "" }: { name: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const hash = Array.from(name).reduce((n, c) => n + c.charCodeAt(0), 0)
  const dim = size === "sm" ? "size-5 text-[9px]" : size === "lg" ? "size-10 text-sm" : "size-8 text-xs"
  return (
    <span className={`grid shrink-0 place-items-center rounded-full font-bold ${dim} ${AVATAR[hash % AVATAR.length]} ${className}`} aria-hidden>
      {initials(name)}
    </span>
  )
}

export function SenderBadge({ role, refId }: { role: "customer" | "technician"; refId?: string }) {
  return role === "customer"
    ? <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] font-semibold text-blue-600">Khách</span>
    : <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[11px] font-semibold text-orange-600">KTV {refId}</span>
}

const ISSUE_STYLE: Record<IssueKey, { tone: Tone; icon: ReactNode }> = {
  usage: { tone: "purple", icon: <CircleHelp className="size-3.5" /> },
  no_notification: { tone: "red", icon: <Bell className="size-3.5" /> },
  warranty: { tone: "green", icon: <Shield className="size-3.5" /> },
  order_status: { tone: "amber", icon: <Wrench className="size-3.5" /> },
  payment: { tone: "blue", icon: <CreditCard className="size-3.5" /> },
  app_bug: { tone: "red", icon: <Smartphone className="size-3.5" /> },
  other: { tone: "gray", icon: <span className="text-xs leading-none">···</span> },
}

export function IssueChip({ issue }: { issue: IssueKey }) {
  const s = ISSUE_STYLE[issue]
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${TONE[s.tone].chip}`}>
      {s.icon}{ISSUE_LABEL[issue]}
    </span>
  )
}

export function TagChip({ tag }: { tag: NonNullable<Ticket["tag"]> }) {
  return <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${TONE[tag.tone].chip}`}>{tag.label}</span>
}

/** Chấm màu đầu dòng theo trạng thái. */
export function statusDot(t: Ticket, meId: string): string {
  if (t.status === "closed") return TONE.green.dot
  if (t.status === "waiting_customer") return TONE.purple.dot
  if (t.status === "new") return TONE.orange.dot
  return t.assignee?.id === meId ? TONE.blue.dot : TONE.gray.dot
}

export function StatusBadge({ t, meId }: { t: Ticket; meId: string }) {
  const own = t.assignee?.id === meId
  if (t.status === "new") {
    return <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-600"><i className="size-1.5 rounded-full bg-orange-500" />Mới</span>
  }
  if (t.status === "closed") {
    return <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"><i className="size-1.5 rounded-full bg-emerald-500" />Đã xử lý</span>
  }
  if (!own && t.assignee) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 py-0.5 pl-0.5 pr-2.5 text-xs font-semibold text-slate-600">
        <Avatar name={t.assignee.name} size="sm" />{t.assignee.short} đang giữ
      </span>
    )
  }
  const waiting = t.status === "waiting_customer"
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${waiting ? TONE.purple.chip : TONE.blue.chip}`}>
        <i className={`size-1.5 rounded-full ${waiting ? TONE.purple.dot : TONE.blue.dot}`} />{waiting ? "Chờ khách" : "Đang xử lý"}
      </span>
      <span className="text-xs text-muted">(Tôi)</span>
    </span>
  )
}

export function Warn({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />{children}
    </p>
  )
}