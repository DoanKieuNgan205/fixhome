import "server-only"
// Lớp đọc dữ liệu khu vực hoạt động, gọi API /admin/operating-areas.
import type { Area, AreaFilterStatus, AreaList, AreaStats } from "./area-types"
import { getProvinces } from "@/lib/api/administrative-read"
import {
  fetchArea, fetchAreaPage, WARD_CODE, AreaApiError,
  type RawArea, type RawAreaPage,
} from "./operating-areas-api"

export type AreaQuery = {
  q?: string
  city?: string
  status?: AreaFilterStatus
  warn?: boolean
  page: number
  pageSize: number
}

export function toArea(r: RawArea): Area {
  const n = Number(r.ward_code) || 0
  return {
    code: r.ward_code,
    name: r.full_name || r.name,
    city: r.province_name,
    provinceCode: r.province_code,
    wardCode: r.ward_code,
    wards: 1,
    // Backend chưa cung cấp các số liệu dưới đây
    registered: 0, ready: 0, waiting: 0, orders30d: 0, views7d: 0,
    enabled: r.is_active,
    offMessage: "",
    collectPhone: false,
    autoEnable: { enabled: false, minTech: 3, hours: 24, alertBelow: 2 },
    areaKm2: 0,
    pos: { x: 10 + ((n * 13) % 80), y: 10 + ((n * 17) % 80) },
    techs: [],
    customers: [],
  }
}

const EMPTY: RawAreaPage = { content: [], page: 1, page_size: 10, total_elements: 0, total_pages: 0, first: true, last: true }

type Filter = Omit<AreaQuery, "page" | "pageSize">

async function fetchFiltered(f: Filter, page: number, pageSize: number): Promise<RawAreaPage> {
  // Backend chưa có dữ liệu cho các bộ lọc này
  if (f.status === "no_tech" || f.status === "scheduled" || f.warn) return EMPTY

  const qs = new URLSearchParams({ page: String(page), page_size: String(Math.min(100, Math.max(1, pageSize))) })
  if (f.q?.trim()) qs.set("keyword", f.q.trim())
  if (f.status === "on") qs.set("is_active", "true")
  if (f.status === "off") qs.set("is_active", "false")
  if (f.city) {
    // UI lọc theo tên tỉnh, backend lọc theo mã tỉnh
    const provinces = await getProvinces().catch(() => [])
    const code = provinces.find((p) => p.name === f.city)?.code
    if (!code) return EMPTY
    qs.set("province_code", code)
  }
  return fetchAreaPage(qs)
}

async function countActive(isActive: boolean): Promise<number> {
  const qs = new URLSearchParams({ page: "1", page_size: "1", is_active: String(isActive) })
  return (await fetchAreaPage(qs)).total_elements
}

type Summary = { total_areas?: number; active_areas?: number; inactive_areas?: number }

/** Số liệu thẻ thống kê: lấy từ `summary` của backend (một lần gọi, không lọc). Thiếu summary thì đếm lại. */
async function getSummary(): Promise<{ total: number; on: number; off: number }> {
  const page = (await fetchAreaPage(new URLSearchParams({ page: "1", page_size: "1" }))) as RawAreaPage & { summary?: Summary }
  const s = page.summary
  if (s && typeof s.active_areas === "number" && typeof s.inactive_areas === "number") {
    return { on: s.active_areas, off: s.inactive_areas, total: typeof s.total_areas === "number" ? s.total_areas : s.active_areas + s.inactive_areas }
  }
  const [on, off] = await Promise.all([countActive(true), countActive(false)])
  return { on, off, total: on + off }
}

export async function getAreas(query: AreaQuery): Promise<AreaList> {
  const [pageData, sum] = await Promise.all([
    fetchFiltered(query, query.page, query.pageSize),
    getSummary(),
  ])
  const stats: AreaStats = {
    total: sum.total,
    on: sum.on,
    off: sum.off,
    noTech: 0,   // đã bỏ khỏi giao diện, giữ để khớp kiểu AreaStats
    missed7d: 0, // đã bỏ khỏi giao diện, giữ để khớp kiểu AreaStats
  }
  return {
    items: pageData.content.map(toArea),
    total: pageData.total_elements,
    totalPages: Math.max(1, pageData.total_pages),
    stats,
    warningCount: 0,
  }
}

/** Lấy toàn bộ khu vực khớp bộ lọc (dùng cho xuất CSV). Trang 1 lấy trước, các trang còn lại gọi song song. */
export async function getAllAreas(f: Filter): Promise<Area[]> {
  const size = 100
  const first = await fetchFiltered(f, 1, size)
  const pages = Math.min(first.total_pages, 60) // chặn trên 6.000 dòng
  const rest = pages > 1
    ? await Promise.all(Array.from({ length: pages - 1 }, (_, i) => fetchFiltered(f, i + 2, size)))
    : []
  return [first, ...rest].flatMap((p) => p.content).map(toArea)
}

export async function getArea(code: string): Promise<Area> {
  if (!WARD_CODE.test(code)) throw new Error("NOT_FOUND")
  try {
    return toArea(await fetchArea(code))
  } catch (e) {
    if (e instanceof AreaApiError && e.status === 404) throw new Error("NOT_FOUND")
    throw e
  }
}