// lib/operator/violation-read.ts
// Lớp đọc dữ liệu hồ sơ vi phạm. Hiện dùng dữ liệu mẫu.
// TODO: khi có API, thay bằng backendGet("/operator/customer-violations", ...).
import { allCases } from "./mock-customer-violations"
import type { CaseList, CaseStats, SourceKind, ViolationCase, VType } from "./customer-violation-types"

export type CaseQuery = { tab: "pending" | "resolved"; q?: string; type?: VType; source?: SourceKind; page: number; pageSize: number }
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

export function filterCases(query: Omit<CaseQuery, "page" | "pageSize">): ViolationCase[] {
  const q = query.q ? norm(query.q) : ""
  return allCases()
    .filter((c) => c.status === query.tab)
    .filter((c) => !query.type || c.type === query.type)
    .filter((c) => !query.source || c.source.kind === query.source)
    .filter((c) => !q || norm(`${c.code} ${c.customer.name} ${c.customer.code} ${c.customer.phone} ${c.order.code}`).includes(q))
    .sort((a, b) => (query.tab === "pending" ? a.createdAt.localeCompare(b.createdAt) : (b.action?.at ?? "").localeCompare(a.action?.at ?? "")))
}

export function getStats(nowMs: number): CaseStats {
  const all = allCases()
  const month = new Date(nowMs).toISOString().slice(0, 7)
  return {
    pending: all.filter((c) => c.status === "pending").length,
    suspended: all.filter((c) => c.action?.kind === "suspend" && c.action.until && new Date(c.action.until).getTime() > nowMs).length,
    banned: all.filter((c) => c.action?.kind === "ban" && !c.action.approval).length,
    resolvedMonth: all.filter((c) => c.status === "resolved" && (c.action?.at ?? "").startsWith(month)).length,
  }
}

export async function getCases(query: CaseQuery): Promise<CaseList> {
  const rows = filterCases(query)
  const start = (query.page - 1) * query.pageSize
  const nowMs = Date.now()
  return {
    items: rows.slice(start, start + query.pageSize), total: rows.length, totalPages: Math.max(1, Math.ceil(rows.length / query.pageSize)),
    resolved: allCases().filter((c) => c.status === "resolved").length, stats: getStats(nowMs), now: new Date(nowMs).toISOString(),
  }
}

export async function getCase(code: string): Promise<{ vcase: ViolationCase; now: string }> {
  const c = allCases().find((x) => x.code === code)
  if (!c) throw new Error("NOT_FOUND")
  return { vcase: c, now: new Date().toISOString() }
}