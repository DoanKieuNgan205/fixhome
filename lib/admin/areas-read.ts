// lib/admin/areas-read.ts
// Lớp đọc dữ liệu khu vực hoạt động. Hiện dùng dữ liệu mẫu.
// TODO: khi có API, thay thân hàm bằng backendGet("/admin/service-areas", ...) và map sang Area.
import { AREAS, MISSED_ROWS } from "./mock-areas"
import {
  statusOf, type Area, type AreaFilterStatus, type AreaList, type AreaStats, type MissedData, type MissedRange,
} from "./area-types"

export type AreaQuery = {
  q?: string
  city?: string
  status?: AreaFilterStatus
  warn?: boolean // chỉ hiện khu vực có cảnh báo
  page: number
  pageSize: number
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
export const hasWarning = (a: Area) => a.enabled && (a.ready === 0 || a.ready < a.autoEnable.alertBelow)

export function filterAreas(query: Omit<AreaQuery, "page" | "pageSize">): Area[] {
  const q = query.q ? norm(query.q) : ""
  return AREAS.filter((a) => {
    if (query.city && a.city !== query.city) return false
    if (query.status === "scheduled") {
      if (a.enabled || !a.reenableAt) return false
    } else if (query.status && statusOf(a) !== query.status) return false
    if (query.warn && !hasWarning(a)) return false
    if (q && !norm(`${a.name} ${a.city} ${a.code}`).includes(q)) return false
    return true
  })
}

/** Các thành phố đang có khu vực (dùng cho bộ lọc). */
export function listCities(): string[] {
  return Array.from(new Set(AREAS.map((a) => a.city))).sort((a, b) => a.localeCompare(b, "vi"))
}

export function getStats(): AreaStats {
  const s: AreaStats = { total: AREAS.length, on: 0, off: 0, noTech: 0, missed7d: MISSED_ROWS.reduce((n, r) => n + r.tries, 0) }
  for (const a of AREAS) {
    const st = statusOf(a)
    if (st === "on") s.on++
    else if (st === "off") s.off++
    else s.noTech++
  }
  return s
}

export async function getAreas(query: AreaQuery): Promise<AreaList> {
  const all = filterAreas(query)
  const start = (query.page - 1) * query.pageSize
  return {
    items: all.slice(start, start + query.pageSize),
    total: all.length,
    totalPages: Math.max(1, Math.ceil(all.length / query.pageSize)),
    stats: getStats(),
    warningCount: AREAS.filter(hasWarning).length,
  }
}

export async function getArea(code: string): Promise<Area> {
  const a = AREAS.find((x) => x.code === code)
  if (!a) throw new Error("NOT_FOUND")
  return a
}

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