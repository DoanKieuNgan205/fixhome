// lib/admin/area-types.ts
/** Tên tỉnh/thành phố (lấy từ GET /provinces). */
export type City = string

/** on = bật và có KTV; no_tech = bật nhưng chưa có KTV sẵn sàng; off = đã tắt */
export type AreaStatus = "on" | "no_tech" | "off"
export type AreaFilterStatus = AreaStatus | "scheduled"

export const STATUS_LABEL: Record<AreaStatus, string> = { on: "Bật", no_tech: "Chưa có KTV", off: "Tắt" }

export type AutoEnable = {
  enabled: boolean
  minTech: number // tự bật khi có từ N KTV
  hours: number // sẵn sàng liên tục trong N giờ
  alertBelow: number // cảnh báo khi KTV sẵn sàng dưới N
}

export type AreaTech = { id: string; name: string; phone: string; state: "ready" | "busy" | "offline"; orders30d: number }
export type WaitingCustomer = { id: string; name: string; phone: string; service: string; at: string; notified: boolean }

export type Area = {
  code: string // ví dụ SGN-Q1
  name: string
  city: City
  provinceCode?: string // mã tỉnh/thành (từ /provinces)
  wardCode?: string // mã phường/xã (từ /provinces/{code}/wards)
  wards: number
  registered: number // KTV đăng ký
  ready: number // KTV đang sẵn sàng
  waiting: number // khách đang chờ
  orders30d: number
  views7d: number // lượt thử đặt trong 7 ngày
  enabled: boolean
  reenableAt?: string // ISO, khi tắt có hẹn giờ
  offReason?: string
  offMessage: string // thông báo hiển thị cho khách khi tắt
  collectPhone: boolean
  autoEnable: AutoEnable
  areaKm2: number
  pos: { x: number; y: number } // vị trí tâm trên bản đồ minh họa (0–100)
  techs: AreaTech[]
  customers: WaitingCustomer[]
}

export function statusOf(a: Pick<Area, "enabled" | "ready">): AreaStatus {
  if (!a.enabled) return "off"
  return "on" // TODO: trả "no_tech" khi backend có số KTV sẵn sàng (a.ready === 0)
}

export type AreaStats = { total: number; on: number; off: number; noTech: number; missed7d: number }
export type AreaList = { items: Area[]; total: number; totalPages: number; stats: AreaStats; warningCount: number }

export type MissedRow = {
  code: string; name: string; city: City
  tries: number; leftPhone: number; notNotified: number; readyTech: number; top?: boolean
}
export type MissedRange = "7" | "30" | "custom"
export type MissedData = {
  total: number; leftPhone: number
  series: { label: string; tries: number; phones: number }[]
  rows: MissedRow[]
}

export const dmy = (iso: string) => {
  const d = new Date(iso)
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`
}
export const hm = (iso: string) => {
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
}

// TODO: backend chưa có số KTV sẵn sàng nên chưa có cảnh báo.
// Khi có dữ liệu, trả về: a.enabled && (a.ready === 0 || a.ready < a.autoEnable.alertBelow)
export const hasWarning = (_a: Area): boolean => false