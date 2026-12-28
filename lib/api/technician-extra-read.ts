import "server-only"
import { backendGet } from "./backend-get"

type Raw = Record<string, unknown>
const isObj = (v: unknown): v is Raw => !!v && typeof v === "object" && !Array.isArray(v)
const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0)
const text = (v: unknown) => (v == null ? "" : String(v))
const arr = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter(isObj) : [])

// ---------- Hiệu suất ----------
export type TechPerformance = {
  from: string
  to: string
  timezone: string
  totalOrders: number
  completedOrders: number
  cancelledOrders: number
  completionRate: number // 0..1
  grossRevenue: number
  reviewCount: number
  averageRating: number
  /** Từ 5 sao xuống 1 sao */
  ratings: { star: number; count: number }[]
}

// GET /admin/technicians/{id}/performance?from=&to= (hoặc date / month / year)
export async function getTechnicianPerformance(
  id: number | string,
  range: { from?: string; to?: string; month?: string; year?: string } = {},
): Promise<TechPerformance> {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(range)) if (v) qs.set(k, v)
  const q = qs.toString()
  const raw = await backendGet<unknown>(`/admin/technicians/${encodeURIComponent(String(id))}/performance${q ? `?${q}` : ""}`)
  const o = isObj(raw) ? raw : {}
  const total = num(o.totalOrders)
  const completed = num(o.completedOrders)
  const dist = isObj(o.ratingDistribution) ? o.ratingDistribution : {}
  return {
    from: text(o.from),
    to: text(o.to),
    timezone: text(o.timezone),
    totalOrders: total,
    completedOrders: completed,
    cancelledOrders: num(o.cancelledOrders),
    completionRate: total > 0 ? completed / total : 0,
    grossRevenue: num(o.grossRevenue),
    reviewCount: num(o.reviewCount),
    averageRating: num(o.averageRating),
    ratings: [5, 4, 3, 2, 1].map((star) => ({ star, count: num(dist[String(star)]) })),
  }
}

// ---------- Công nợ ----------
export type TechDebtItem = {
  orderId: number
  feeAmount: number
  collectedAmount: number
  outstandingAmount: number
  assessedAt: string
}
export type TechDebt = {
  outstandingAmount: number
  outstandingOrders: number
  items: TechDebtItem[]
  page: number
  pageSize: number
  total: number
}

// GET /admin/technicians/{id}/debt?page=&page_size=   (page bắt đầu từ 1)
export async function getTechnicianDebt(id: number | string, page = 1, pageSize = 20): Promise<TechDebt> {
  const raw = await backendGet<unknown>(
    `/admin/technicians/${encodeURIComponent(String(id))}/debt?page=${Math.max(1, page)}&page_size=${pageSize}`,
  )
  const o = isObj(raw) ? raw : {}
  const orders = isObj(o.orders) ? o.orders : {}
  return {
    outstandingAmount: num(o.outstandingAmount),
    outstandingOrders: num(o.outstandingOrders),
    items: arr(orders.items).map((r) => ({
      orderId: num(r.orderId),
      feeAmount: num(r.feeAmount),
      collectedAmount: num(r.collectedAmount),
      outstandingAmount: num(r.outstandingAmount),
      assessedAt: text(r.assessedAt),
    })),
    page: num(orders.page),
    pageSize: num(orders.pageSize),
    total: num(orders.totalItems),
  }
}

// ---------- Nhật ký đổi trạng thái ----------
export type TechAuditItem = {
  id: number
  actorAccountId: number
  previousStatus: string
  status: string
  reason: string
  createdAt: string
}
export type TechAudit = { items: TechAuditItem[]; page: number; pageSize: number; total: number }

// GET /admin/technicians/{id}/audit?page=&page_size=
export async function getTechnicianAudit(id: number | string, page = 1, pageSize = 20): Promise<TechAudit> {
  const raw = await backendGet<unknown>(
    `/admin/technicians/${encodeURIComponent(String(id))}/audit?page=${Math.max(1, page)}&page_size=${pageSize}`,
  )
  const o = isObj(raw) ? raw : {}
  return {
    items: arr(o.items).map((r) => ({
      id: num(r.id),
      actorAccountId: num(r.actorAccountId),
      previousStatus: text(r.previousStatus),
      status: text(r.status),
      reason: text(r.reason),
      createdAt: text(r.createdAt),
    })),
    page: num(o.page),
    pageSize: num(o.pageSize),
    total: num(o.totalItems),
  }
}

// ---------- Tên KTV theo id ----------
// GET /admin/technicians/names?ids=1&ids=2 -> { "1": "Nguyễn A", "2": "Trần B" }
export async function getTechnicianNames(ids: number[]): Promise<Record<string, string>> {
  const uniq = [...new Set(ids.filter((n) => Number.isInteger(n) && n > 0))]
  if (uniq.length === 0) return {}
  const qs = uniq.map((n) => `ids=${n}`).join("&")
  const raw = await backendGet<unknown>(`/admin/technicians/names?${qs}`)
  const out: Record<string, string> = {}
  if (isObj(raw)) for (const [k, v] of Object.entries(raw)) out[k] = text(v)
  return out
}