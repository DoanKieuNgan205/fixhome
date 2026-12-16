// lib/api/revenue-read.ts
// Đọc số liệu doanh thu cho trang Tổng quan admin (chạy ở server).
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

type TopTechResponse = {
  from: string
  to: string
  timezone: string
  currency: string
  items: TopTechnician[]
}

/** Tháng và năm hiện tại theo giờ Việt Nam */
export function currentVnMonth(now = new Date()): { month: string; year: string } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit" })
    .formatToParts(now)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ""
  return { month: String(Number(get("month"))), year: get("year") }
}

export function getCommissionSummary(month: string, year: string) {
  const qs = new URLSearchParams({ month, year })
  return backendGet<CommissionSummary>(`/admin/revenue/commissions?${qs}`)
}

export function getTopTechnicians(month: string, year: string) {
  const qs = new URLSearchParams({ month, year })
  return backendGet<TopTechResponse>(`/admin/revenue/top-technicians?${qs}`)
}