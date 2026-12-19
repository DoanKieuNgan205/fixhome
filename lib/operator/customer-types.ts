// lib/operator/customer-types.ts
// Kiểu dữ liệu & hàm định dạng cho "Hồ sơ khách hàng" (nhân viên vận hành).
import type { Tone } from "./support-types"

export type CustStatus = "active" | "suspended" | "banned"
export type CustTab = "all" | "active" | "locked" | "vip"

export const STATUS_LABEL: Record<CustStatus, string> = { active: "Hoạt động", suspended: "Tạm khóa", banned: "Đã khóa" }

export type Address = { label: string; line: string; isDefault?: boolean; note?: string; lastUsed?: string }
export type Device = { name: string; lastRepair: string; note: string; tag: string }
export type OrderStatus = "done" | "cancelled_by_customer" | "unpriced" | "in_progress"
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  done: "Hoàn thành", cancelled_by_customer: "Khách hủy trước", unpriced: "Chưa chốt giá", in_progress: "Đang xử lý",
}
export type OrderRow = { code: string; title: string; date: string; status: OrderStatus; price: number | null }
export type LinkedCase = { kind: "complaint" | "support"; code: string; date: string; subject: string; state: string; tone: Tone }
export type CustNote = { id: string; author: string; text: string; at: string }
export type Violation = { reason: string; note: string; at: string; by: string }

export type Customer = {
  code: string // KH-10234
  name: string
  vip: boolean
  phone: string
  email: string
  district: string
  city: string
  status: CustStatus
  complaints: number
  joinedAt: string
  ordersTotal: number
  addresses: Address[]
  devices: Device[]
  orders: OrderRow[]
  cases: LinkedCase[]
  notes: CustNote[]
  violations: Violation[]
}

export type CustomerStats = { total: number; active: number; suspended: number; banned: number; locked: number; vip: number }
export type CustomerList = { items: Customer[]; total: number; totalPages: number; stats: CustomerStats; cities: string[] }

const TZ = "Asia/Ho_Chi_Minh"
const dFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" })
const tFmt = new Intl.DateTimeFormat("vi-VN", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false })
export const fmtDate = (iso: string) => dFmt.format(new Date(iso))
export const fmtTime = (iso: string) => tFmt.format(new Date(iso))
export const fmtDateTime = (iso: string) => `${fmtTime(iso)} ${fmtDate(iso)}`
export const maskEmail = (e: string) => {
  const [u, d] = e.split("@")
  return d ? `${u.slice(0, 3)}***@${d}` : e
}