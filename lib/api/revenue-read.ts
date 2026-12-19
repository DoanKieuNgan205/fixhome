// lib/api/revenue-read.ts
// Đọc số liệu doanh thu cho trang Tổng quan và trang Doanh thu & đối soát (chạy ở server).
import "server-only"
import { backendGet } from "./backend-get"

export type CommissionSummary = {
  from: string
  to: string
  timezone: string
  currency: string
  collected_amount: number
  outstanding_amount: number
  undated_outstanding_amount: number
}

export type TopTechnician = {
  technician_id: number
  full_name: string
  completed_orders: number
  gross_revenue: number
}

export type TopTechnicians = {
  from: string
  to: string
  timezone: string
  currency: string
  items: TopTechnician[]
}

/** Ngày hiện tại theo giờ Việt Nam */
function vnToday(now = new Date()): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0)
  return { year: get("year"), month: get("month"), day: get("day") }
}

export type Period = {
  /** Tham số gửi cho backend: luôn là from + to (backend chỉ nhận MỘT kiểu bộ lọc thời gian) */
  qs: URLSearchParams
  kind: "month" | "range"
  /** Giá trị ô chọn tháng, dạng YYYY-MM */
  month: string
  from: string
  to: string
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/
const ISO_MONTH = /^(\d{4})-(\d{2})$/
const p2 = (n: number) => String(n).padStart(2, "0")

/** Một tháng → khoảng ngày [ngày 1, ngày cuối], không vượt quá hôm nay. */
function monthRange(year: number, month: number): { from: string; to: string } {
  const t = vnToday()
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const isCurrent = t.year === year && t.month === month
  const toDay = isCurrent ? Math.min(last, t.day) : last
  return { from: `${year}-${p2(month)}-01`, to: `${year}-${p2(month)}-${p2(toDay)}` }
}

/** Chọn kỳ báo cáo: khoảng ngày (nếu hợp lệ) > tháng > tháng hiện tại. */
export function buildPeriod(sp: { month?: string; from?: string; to?: string } = {}): Period {
  const t = vnToday()
  const defMonth = `${t.year}-${p2(t.month)}`
  if (sp.from && sp.to && ISO_DAY.test(sp.from) && ISO_DAY.test(sp.to) && sp.from <= sp.to) {
    return { qs: new URLSearchParams({ from: sp.from, to: sp.to }), kind: "range", month: defMonth, from: sp.from, to: sp.to }
  }
  const m = sp.month ? ISO_MONTH.exec(sp.month) : null
  const ok = m && Number(m[2]) >= 1 && Number(m[2]) <= 12
  const year = ok ? Number(m![1]) : t.year
  const month = ok ? Number(m![2]) : t.month
  const r = monthRange(year, month)
  return { qs: new URLSearchParams({ from: r.from, to: r.to }), kind: "month", month: `${year}-${p2(month)}`, from: "", to: "" }
}

export const getCommissionSummary = (qs: URLSearchParams) =>
  backendGet<CommissionSummary>(`/admin/revenue/commissions?${qs}`)

export const getTopTechnicians = (qs: URLSearchParams) =>
  backendGet<TopTechnicians>(`/admin/revenue/top-technicians?${qs}`)