import "server-only"
// Lớp đọc dữ liệu khu vực hoạt động, gọi API /admin/operating-areas.
import { MISSED_ROWS } from "./mock-areas"
import type { Area, AreaFilterStatus, AreaList, AreaStats, MissedData, MissedRange } from "./area-types"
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

// TODO: backend chưa có số KTV sẵn sàng nên chưa có cảnh báo
// export const hasWarning = (_a: Area) => false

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

export async function getAreas(query: AreaQuery): Promise<AreaList> {
  const [pageData, on, off] = await Promise.all([
    fetchFiltered(query, query.page, query.pageSize),
    countActive(true),
    countActive(false),
  ])
  const stats: AreaStats = {
    total: on + off,
    on,
    off,
    noTech: 0, // TODO: cần số KTV sẵn sàng từ backend
    missed7d: MISSED_ROWS.reduce((n, r) => n + r.tries, 0), // vẫn là dữ liệu mẫu
  }
  return {
    items: pageData.content.map(toArea),
    total: pageData.total_elements,
    totalPages: Math.max(1, pageData.total_pages),
    stats,
    warningCount: 0,
  }
}

/** Lấy toàn bộ kết quả theo bộ lọc (dùng cho xuất CSV). */
export async function getAllAreas(f: Filter): Promise<Area[]> {
  const out: Area[] = []
  for (let page = 1; page <= 50; page++) {
    const d = await fetchFiltered(f, page, 100)
    out.push(...d.content.map(toArea))
    if (d.last || d.content.length === 0) break
  }
  return out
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

// "Nhu cầu bị bỏ lỡ": chưa có API, giữ dữ liệu mẫu
export async function getMissedDemand(range: MissedRange, city?: string, from?: string, to?: string): Promise<MissedData> {
  const days = range === "30" ? 30 : range === "custom" && from && to
    ? Math.max(1, Math.min(90, Math.round((+new Date(to) - +new Date(from)) / 86400000) + 1)) : 7
  const factor = days / 7
  const rows = MISSED_ROWS.filter((r) => !city || r.city === city).map((r) => ({
    ...r,
    tries: Math.round(r.tries * factor),
    leftPhone: Math.round(r.leftPhone * factor),
    notNotified: Math.round(r.notNotified * factor),
  }))
  const total = rows.reduce((n, r) => n + r.tries, 0)
  const leftPhone = rows.reduce((n, r) => n + r.leftPhone, 0)
  const end = to ? new Date(to) : new Date()
  const points = Math.min(days, 14)
  const series = Array.from({ length: points }, (_, i) => {
    const d = new Date(end); d.setDate(d.getDate() - (points - 1 - i) * Math.ceil(days / points))
    const t = Math.round((total / points) * (0.75 + (i / points) * 0.5))
    return {
      label: `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`,
      tries: t,
      phones: Math.round(t * (leftPhone / Math.max(1, total))),
    }
  })
  return { total, leftPhone, series, rows }
}