// lib/operator/review-read.ts
// Lớp đọc đánh giá của khách cho nhân viên vận hành.
// Gọi route nội bộ /api/operator/reviews (route phía server giữ token, giống repair-orders).
// Backend: GET /operator/reviews và GET /operator/reviews/{reviewId}

export type Review = {
  id: number
  orderId: number
  customerId: number
  technicianId: number
  rating: number
  comment: string
  /** Giá trị gốc của backend (chưa biết danh sách giá trị, nên giữ nguyên chuỗi) */
  statusRaw: string
  createdAt: string
  updatedAt: string
}

export type ReviewPage = {
  items: Review[]
  page: number
  pageSize: number
  totalElements: number
  totalPages: number
}

export type ReviewFilter = {
  orderId?: number
  technicianId?: number
  customerId?: number
  page?: number // bắt đầu từ 1
  pageSize?: number // 1..100
}

type Dto = Record<string, unknown>

const BASE = "/api/operator/reviews"

function num(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function toReview(d: Dto): Review {
  return {
    id: num(d.id),
    orderId: num(d.order_id),
    customerId: num(d.customer_id),
    technicianId: num(d.technician_id),
    rating: num(d.rating),
    comment: typeof d.comment === "string" ? d.comment : "",
    statusRaw: typeof d.status === "string" ? d.status : "",
    createdAt: typeof d.created_at === "string" ? d.created_at : "",
    updatedAt: typeof d.updated_at === "string" ? d.updated_at : "",
  }
}

async function get(path: string, query: Record<string, number | undefined>, signal?: AbortSignal): Promise<unknown> {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) if (v !== undefined) sp.set(k, String(v))
  const qs = sp.toString()
  let res: Response
  try {
    res = await fetch(`${BASE}${path}${qs ? `?${qs}` : ""}`, { signal })
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e
    throw new Error("NETWORK")
  }
  const data = (await res.json().catch(() => null)) as unknown
  if (!res.ok) throw new Error((data as { error?: string } | null)?.error ?? "SERVER")
  return data
}

export async function listReviews(f: ReviewFilter = {}, signal?: AbortSignal): Promise<ReviewPage> {
  const raw = (await get(
    "",
    { order_id: f.orderId, technician_id: f.technicianId, customer_id: f.customerId, page: f.page ?? 1, page_size: f.pageSize ?? 20 },
    signal,
  )) as Dto
  const content = Array.isArray(raw?.content) ? (raw.content as Dto[]) : []
  return {
    items: content.map(toReview),
    page: num(raw?.page) || 1,
    pageSize: num(raw?.page_size) || content.length,
    totalElements: num(raw?.total_elements),
    totalPages: num(raw?.total_pages),
  }
}

export async function getReview(id: number | string, signal?: AbortSignal): Promise<Review> {
  if (!/^\d+$/.test(String(id))) throw new Error("NOT_FOUND")
  return toReview((await get(`/${id}`, {}, signal)) as Dto)
}