// lib/operator/complaint-types.ts
// Kiểu dữ liệu cho chức năng Khiếu nại (nhân viên vận hành).
import type { HistoryStep, Operator, Tone } from "./support-types"

export type { HistoryStep, Operator, Tone }
export type ComplaintStatus = "new" | "in_progress" | "resolved"
export type ComplaintTab = "new" | "mine" | "resolved"

export type ComplaintType = "wrong_quote" | "dispute" | "attitude" | "unreasonable_cost" | "quality" | "other"
export const TYPE_KEYS: ComplaintType[] = ["wrong_quote", "dispute", "attitude", "unreasonable_cost", "quality", "other"]
export const TYPE_LABEL: Record<ComplaintType, string> = {
  wrong_quote: "Báo giá không đúng",
  dispute: "Tranh chấp",
  attitude: "Thái độ KTV",
  unreasonable_cost: "Chi phí không hợp lý",
  quality: "Chất lượng dịch vụ",
  other: "Khác",
}

export const TEMPLATE_LABEL: Record<ComplaintType, string> = {
  wrong_quote: "Hoàn tiền chênh lệch báo giá",
  dispute: "Xử lý tranh chấp đơn hàng",
  attitude: "Nhắc nhở thái độ KTV",
  unreasonable_cost: "Điều chỉnh chi phí phát sinh",
  quality: "Bảo hành / làm lại dịch vụ",
  other: "Phản hồi chung",
}
export const TEMPLATE_TEXT: Record<ComplaintType, string> = {
  wrong_quote: "Sau khi đối chiếu báo giá, ảnh hiện trường và lịch sử trao đổi, chúng tôi xác nhận mức giá thực tế vượt báo giá ban đầu. FixHome hoàn lại phần chênh lệch cho khách hàng và nhắc nhở kỹ thuật viên báo giá đúng quy trình.",
  dispute: "Sau khi xem xét bằng chứng của hai bên (GPS, ảnh hiện trường, ghi âm cuộc gọi), chúng tôi đưa ra phương án xử lý như sau: …. Hai bên vui lòng phản hồi nếu có thắc mắc trong 24 giờ.",
  attitude: "Chúng tôi đã ghi nhận phản ánh về thái độ phục vụ. Kỹ thuật viên đã được nhắc nhở và ghi nhận vào hồ sơ đánh giá. FixHome xin lỗi quý khách vì trải nghiệm chưa tốt.",
  unreasonable_cost: "Sau khi thẩm định, khoản chi phí phát sinh chưa phù hợp bảng giá niêm yết. FixHome điều chỉnh về mức đúng quy định và hoàn lại phần chênh lệch cho khách hàng.",
  quality: "FixHome xin lỗi về chất lượng dịch vụ chưa đạt. Chúng tôi sắp xếp kỹ thuật viên khác đến kiểm tra và làm lại miễn phí trong thời gian bảo hành.",
  other: "Chúng tôi đã tiếp nhận và xem xét phản ánh của bạn. Kết quả xử lý: ….",
}

export type PartyRole = "customer" | "technician"
export type Party = { name: string; role: PartyRole; refId?: string; phone: string; rating?: number; experience?: string; team?: string }

export type ComplaintFile = { name: string; size: string; label: string }
export type ComplaintOrder = { code: string; title: string; address: string; status: string; price: number; at: string }
export type Evidence = {
  photos: { count: number; complete: boolean }
  gps: { checkIn: string; checkOut: string; minutes: number; matched: boolean }
  calls: { count: number; recorded: boolean }
  chat: { count: number }
  updatedAt: string
}
export type Note = { id: string; author: string; text: string; at: string; system?: boolean }
export type Conclusion = { text: string; notified: boolean; at: string; by: string }

export type Complaint = {
  code: string // KN-2024-0312
  subject: string
  body: string
  type: ComplaintType
  status: ComplaintStatus
  channel: string
  createdAt: string
  updatedAt: string
  complainant: Party
  respondent: Party
  order: ComplaintOrder
  files: ComplaintFile[]
  evidence: Evidence
  notes: Note[]
  history: HistoryStep[]
  assignee: Operator | null
  escalated: boolean
  draft?: string
  conclusion?: Conclusion
}

export type ComplaintCounts = { new: number; mine: number; resolved: number }
export type ComplaintList = { items: Complaint[]; total: number; totalPages: number; counts: ComplaintCounts; now: string }

/** "Đã chờ 26 giờ" (quá 24 giờ) hoặc "40 phút trước". */
export function waitInfo(iso: string, nowIso: string): { text: string; overdue: boolean } {
  const m = Math.max(0, Math.floor((new Date(nowIso).getTime() - new Date(iso).getTime()) / 60000))
  if (m >= 1440) return { text: `Đã chờ ${Math.floor(m / 60)} giờ`, overdue: true }
  if (m < 1) return { text: "Vừa xong", overdue: false }
  if (m < 60) return { text: `${m} phút trước`, overdue: false }
  return { text: `${Math.floor(m / 60)} giờ trước`, overdue: false }
}