// lib/operator/create-order-payload.ts
// Ghép bản nháp của wizard (Draft) thành body của POST /operator/repair-orders.

import type { CreateOrderPayload } from "@/lib/api/repair-order-actions-client"
import { slots, type Draft } from "./mock-create-order"

/** Draft cộng thêm các field lấy từ API danh mục và vị trí. */
export type OrderDraft = Draft & {
  categoryId?: number | null
  categoryName?: string
  deviceTypeId?: number | null
  deviceTypeName?: string
  latitude?: number | null
  longitude?: number | null
  provinceCode?: string
  wardCode?: string
  wardName?: string
}

export class DraftIncompleteError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "DraftIncompleteError"
  }
}

/* Tọa độ dự phòng CHỈ để chạy thử khi phát triển (không bao giờ dùng ở production).
   Khai báo trong .env.local rồi khởi động lại `npm run dev`:
     NEXT_PUBLIC_DEV_LAT=16.0544
     NEXT_PUBLIC_DEV_LNG=108.2022
   Đơn tạo bằng các giá trị này sẽ có vị trí không đúng thực tế. */
const envNum = (v: string | undefined) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined)
const IS_DEV = process.env.NODE_ENV !== "production"
const DEV_LAT = IS_DEV ? envNum(process.env.NEXT_PUBLIC_DEV_LAT) : undefined
const DEV_LNG = IS_DEV ? envNum(process.env.NEXT_PUBLIC_DEV_LNG) : undefined

const digits = (s: string) => s.replace(/\D/g, "")

/** "Chọn ngày & giờ cụ thể": ghép ngày với giờ bắt đầu của khung giờ, theo giờ Việt Nam (UTC+7). */
function scheduledIso(d: Draft): string | undefined {
  const slot = slots.find((s) => s.id === d.slotId)
  if (!d.date || !slot) return undefined
  const [h = "0", m = "0"] = slot.range.split("-")[0].trim().split(":")
  const t = new Date(`${d.date}T${h.padStart(2, "0")}:${m.padStart(2, "0")}:00+07:00`)
  return Number.isNaN(t.getTime()) ? undefined : t.toISOString()
}

export function buildCreateOrderPayload(d: OrderDraft): CreateOrderPayload {
  const missing: string[] = []

  if (!d.categoryId) missing.push("danh mục dịch vụ (category_id)")
  if (!d.deviceTypeId) missing.push("loại thiết bị (device_type_id)")

  const lat = d.latitude ?? DEV_LAT
  const lng = d.longitude ?? DEV_LNG
  const hasCoords =
    typeof lat === "number" && typeof lng === "number" &&
    Math.abs(lat) <= 90 && Math.abs(lng) <= 180
  if (!hasCoords) {
    missing.push("tọa độ địa chỉ (không xác định được vị trí, hãy nhập đầy đủ hơn: số nhà, đường, phường/xã, thành phố)")
  }

  // Backend bắt buộc ward_code, đúng 5 ký tự
  const ward = (d.wardCode ?? "").trim()
  if (ward.length !== 5) missing.push("phường/xã (ward_code phải đủ 5 ký tự)")

  const scheduled = d.timeMode === "scheduled" ? scheduledIso(d) : undefined
  if (d.timeMode === "scheduled" && !scheduled) missing.push("ngày và khung giờ hẹn")

  if (missing.length) {
    throw new DraftIncompleteError(`Chưa đủ dữ liệu để tạo đơn, còn thiếu: ${missing.join("; ")}.`)
  }

  const symptoms = d.symptoms.length ? `Triệu chứng: ${d.symptoms.join(", ")}.` : ""

  return {
    address: d.address.trim(),
    latitude: lat as number,
    longitude: lng as number,
    category_id: d.categoryId as number,
    device_type_id: d.deviceTypeId as number,
    issue_description: [symptoms, d.description.trim()].filter(Boolean).join(" "),
    requested_time_type: d.timeMode === "asap" ? "NOW" : "SCHEDULED",
    scheduled_at: scheduled,
    ward_code: ward,
    contact_name: d.customerName.trim(),
    contact_phone: digits(d.phone),
    customer_note: d.addressNote.trim() || undefined,
    // TODO: media_ids cần API upload; voucher_code chưa có ô nhập; priority backend không nhận
  }
}