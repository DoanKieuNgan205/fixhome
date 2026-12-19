// lib/operator/violation-types.ts
// Kiểu dữ liệu cho "Tài khoản khách vi phạm" (nhân viên vận hành).
import type { CustStatus } from "./customer-types"

export type VType = "unpaid" | "harassment" | "repeated_cancel" | "fake_info" | "fraud" | "other"
export const V_KEYS: VType[] = ["unpaid", "harassment", "repeated_cancel", "fake_info", "fraud", "other"]
export const V_SHORT: Record<VType, string> = {
  unpaid: "Không trả tiền", harassment: "Quấy rối KTV", repeated_cancel: "Hủy đơn liên tục", fake_info: "Thông tin giả", fraud: "Gian lận", other: "Khác",
}
export const V_LONG: Record<VType, string> = {
  unpaid: "Không trả tiền / Nợ phí dịch vụ", harassment: "Quấy rối / thiếu tôn trọng KTV", repeated_cancel: "Hủy đơn liên tục sát giờ",
  fake_info: "Cung cấp thông tin giả", fraud: "Gian lận / lạm dụng khuyến mãi", other: "Vi phạm khác",
}
export type Severity = "high" | "medium" | "low"
export const SEVERITY: Record<VType, Severity> = { unpaid: "high", harassment: "high", repeated_cancel: "medium", fake_info: "medium", fraud: "high", other: "low" }
export const SEVERITY_LABEL: Record<Severity, string> = { high: "Cao", medium: "Trung bình", low: "Thấp" }

export type SourceKind = "ktv" | "system" | "staff"
export const SOURCE_LABEL: Record<SourceKind, string> = { ktv: "KTV báo", system: "Hệ thống", staff: "Nhân viên" }

export const REASONS = [
  "Vi phạm quy định thanh toán (Cố ý từ chối phí dịch vụ)",
  "Hành vi quấy rối / thiếu tôn trọng KTV",
  "Hủy đơn liên tục gây thiệt hại cho KTV",
  "Cung cấp thông tin sai sự thật",
  "Gian lận / lạm dụng khuyến mãi",
  "Khác",
] as const
export const DEFAULT_REASON: Record<VType, (typeof REASONS)[number]> = {
  unpaid: REASONS[0], harassment: REASONS[1], repeated_cancel: REASONS[2], fake_info: REASONS[3], fraud: REASONS[4], other: REASONS[5],
}
export const SUSPEND_DAYS = [7, 14, 30, 60] as const

export type EvidenceKind = "ktv" | "cskh" | "screenshot" | "operator"
export const EVIDENCE_LABEL: Record<EvidenceKind, string> = { ktv: "KTV tải lên", cskh: "Tổng đài CSKH", screenshot: "Chụp màn hình", operator: "Vận hành tải lên" }
export type Evidence = { id: string; name: string; size: string; kind: EvidenceKind; ext: string; at: string }

export type CaseAction = {
  kind: "suspend" | "ban" | "dismiss"
  days?: number
  until?: string
  autoUnlock: boolean
  reason: string
  note: string
  at: string
  by: string
  approval?: "pending"
}

export type CaseCustomer = { code: string; name: string; phone: string; district: string; city: string; status: CustStatus; registeredAt: string }

export type ViolationCase = {
  code: string // VP-2024-8891
  type: VType
  description: string
  order: { code: string; title: string; at: string }
  source: { kind: SourceKind; name?: string; ref?: string }
  createdAt: string
  priorCount: number
  customer: CaseCustomer
  files: Evidence[]
  status: "pending" | "resolved"
  action?: CaseAction
}

export type CaseStats = { pending: number; suspended: number; banned: number; resolvedMonth: number }
export type CaseList = { items: ViolationCase[]; total: number; totalPages: number; resolved: number; stats: CaseStats; now: string }

export function actionText(a: CaseAction): string {
  if (a.kind === "dismiss") return "Bác bỏ hồ sơ"
  if (a.kind === "suspend") return `Tạm khóa ${a.days} ngày`
  return a.approval === "pending" ? "Đề xuất khóa (chờ duyệt)" : "Khóa vĩnh viễn"
}