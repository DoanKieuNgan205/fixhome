// lib/operator/support-types.ts
// Kiểu dữ liệu và hàm định dạng cho chức năng Yêu cầu hỗ trợ (nhân viên vận hành).

export type TicketStatus = "new" | "in_progress" | "waiting_customer" | "closed"
export type SenderRole = "customer" | "technician"
export type TicketTab = "new" | "mine" | "waiting" | "closed"
export type OwnerFilter = "unassigned" | "others" | "mine"

export const STATUS_LABEL: Record<TicketStatus, string> = {
  new: "Mới",
  in_progress: "Đang xử lý",
  waiting_customer: "Chờ khách phản hồi",
  closed: "Đã xử lý",
}

export type IssueKey = "usage" | "no_notification" | "warranty" | "order_status" | "payment" | "app_bug" | "other"
export const ISSUE_KEYS: IssueKey[] = ["usage", "no_notification", "warranty", "order_status", "payment", "app_bug", "other"]
export const ISSUE_LABEL: Record<IssueKey, string> = {
  usage: "Cách dùng",
  no_notification: "Không nhận thông báo",
  warranty: "Bảo hành",
  order_status: "Trạng thái đơn",
  payment: "Thanh toán",
  app_bug: "Lỗi ứng dụng (Bug iOS)",
  other: "Khác",
}

export type ResultKey = "guided" | "resolved" | "escalated" | "no_response" | "duplicate" | "out_of_scope"
export const RESULT_KEYS: ResultKey[] = ["guided", "resolved", "escalated", "no_response", "duplicate", "out_of_scope"]
export const RESULT_LABEL: Record<ResultKey, string> = {
  guided: "Đã hướng dẫn",
  resolved: "Đã giải quyết",
  escalated: "Chuyển admin (Chờ hotfix)",
  no_response: "Khách không phản hồi",
  duplicate: "Trùng yêu cầu",
  out_of_scope: "Ngoài phạm vi hỗ trợ",
}

export type Tone = "blue" | "orange" | "green" | "amber" | "purple" | "red" | "gray"
export type TicketTag = { label: string; tone: Tone }

export type Operator = { id: string; name: string; short: string }
export type Attachment = { name: string; size: string; type: string }

export type Message = {
  id: string
  kind: "customer" | "staff" | "note"
  author: string
  authorRole?: string
  text: string
  at: string
  attachment?: Attachment
}

export type HistoryStep = { id: string; label: string; actor: string; at: string; tone: Tone }

export type RelatedOrder = { code: string; title: string; status: string; price: number }

export type Resolution = { result: ResultKey; note: string; at: string; by: string }

export type Ticket = {
  code: string // YC-2024-8901
  subject: string
  tag?: TicketTag
  sender: { name: string; role: SenderRole; refId?: string; phone: string }
  issue: IssueKey
  status: TicketStatus
  createdAt: string
  updatedAt: string
  assignee: Operator | null
  relatedLine?: { kind: "order" | "device" | "finance" | "review" | "other"; text: string }
  relatedOrder?: RelatedOrder
  escalated: boolean
  messages: Message[]
  history: HistoryStep[]
  resolution?: Resolution
}

export type TicketCounts = { new: number; mine: number; waiting: number; closed: number }
export type TicketList = { items: Ticket[]; total: number; totalPages: number; counts: TicketCounts; now: string }

/* ----------------------------------------------------------------- định dạng */
const TZ = "Asia/Ho_Chi_Minh"
const timeFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false })
const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" })

export const hm = (iso: string) => timeFmt.format(new Date(iso))

/** "Hôm nay" / "Hôm qua" / "dd/mm/yyyy" theo múi giờ Việt Nam. */
export function dayLabel(iso: string, nowIso: string) {
  const d = dayFmt.format(new Date(iso))
  const now = new Date(nowIso)
  if (d === dayFmt.format(now)) return "Hôm nay"
  if (d === dayFmt.format(new Date(now.getTime() - 86400000))) return "Hôm qua"
  const [y, m, dd] = d.split("-")
  return `${dd}/${m}/${y}`
}

/** "10:32 Hôm nay" */
export const stamp = (iso: string, nowIso: string) => `${hm(iso)} ${dayLabel(iso, nowIso)}`

export function relative(iso: string, nowIso: string) {
  const m = Math.max(0, Math.floor((new Date(nowIso).getTime() - new Date(iso).getTime()) / 60000))
  if (m < 1) return "Vừa xong"
  if (m < 60) return `${m} phút trước`
  if (m < 1440) {
    const h = Math.floor(m / 60), r = m % 60
    return r >= 10 && h < 3 ? `${h} giờ ${r}p trước` : `${h} giờ trước`
  }
  return `${Math.floor(m / 1440)} ngày trước`
}

export const maskPhone = (p: string) => (p.length >= 8 ? `${p.slice(0, 4)} *** ${p.slice(-3)}` : p)

export const initials = (name: string) => {
  const w = name.trim().split(/\s+/)
  return ((w.length > 1 ? w[w.length - 2][0] : "") + w[w.length - 1][0]).toUpperCase()
}

export const money = (n: number) => n.toLocaleString("vi-VN") + "đ"

/** Dòng "Tạo lúc … · Xử lý bởi …" */
export function ownerText(t: Ticket, meId: string) {
  if (!t.assignee) return "Chưa có người nhận"
  return `Xử lý bởi ${t.assignee.short}${t.assignee.id === meId ? " (Tôi)" : ""}`
}