// lib/operator/customer-read.ts
// Lớp đọc dữ liệu hồ sơ khách hàng. Hiện dùng dữ liệu mẫu.
// TODO: khi có API, thay bằng backendGet("/operator/customers", ...).
import { allCustomers } from "./mock-customers"
import type { Customer, CustomerList, CustomerStats, CustStatus, CustTab } from "./customer-types"

export type CustomerQuery = { tab: CustTab; q?: string; city?: string; tier?: "vip" | "regular"; status?: CustStatus; page: number; pageSize: number }
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

export function filterCustomers(query: Omit<CustomerQuery, "page" | "pageSize">): Customer[] {
  const q = query.q ? norm(query.q) : ""
  return allCustomers()
    .filter((c) => query.tab === "active" ? c.status === "active" : query.tab === "locked" ? c.status !== "active" : query.tab === "vip" ? c.vip : true)
    .filter((c) => !query.city || c.city === query.city)
    .filter((c) => !query.tier || (query.tier === "vip" ? c.vip : !c.vip))
    .filter((c) => !query.status || c.status === query.status)
    .filter((c) => !q || norm(`${c.code} ${c.name} ${c.phone} ${c.email}`).includes(q))
}

export function getStats(): CustomerStats {
  const all = allCustomers()
  const count = (s: CustStatus) => all.filter((c) => c.status === s).length
  return { total: all.length, active: count("active"), suspended: count("suspended"), banned: count("banned"), locked: all.length - count("active"), vip: all.filter((c) => c.vip).length }
}

export async function getCustomers(query: CustomerQuery): Promise<CustomerList> {
  const rows = filterCustomers(query)
  const start = (query.page - 1) * query.pageSize
  return {
    items: rows.slice(start, start + query.pageSize), total: rows.length,
    totalPages: Math.max(1, Math.ceil(rows.length / query.pageSize)),
    stats: getStats(), cities: [...new Set(allCustomers().map((c) => c.city))].sort(),
  }
}

export async function getCustomer(code: string): Promise<Customer | null> {
  return allCustomers().find((c) => c.code === code) ?? null
}