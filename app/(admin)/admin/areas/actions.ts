"use server"
// app/(admin)/admin/areas/actions.ts
// Các thao tác thay đổi khu vực. Hiện ghi vào dữ liệu mẫu trong bộ nhớ.
// TODO: khi có API, thay thân hàm bằng backendPost/backendPatch("/admin/service-areas/...").
import { revalidatePath } from "next/cache"
import { AREAS } from "@/lib/admin/mock-areas"
import { getProvinces, getWards, type Province, type Ward } from "@/lib/api/administrative-read"
import type { AutoEnable } from "@/lib/admin/area-types"

export type ActionResult = { ok: true; message: string } | { ok: false; error: string }

function find(code: string) {
  return AREAS.find((a) => a.code === code)
}

export async function enableArea(input: { code: string; reason: string; notify: boolean; channel: "sms" | "zns" | "app" }): Promise<ActionResult> {
  const a = find(input.code)
  if (!a) return { ok: false, error: "Không tìm thấy khu vực." }
  if (!input.reason.trim()) return { ok: false, error: "Vui lòng nhập lý do bật khu vực." }
  const n = input.notify ? a.customers.filter((c) => !c.notified).length : 0
  a.enabled = true
  a.reenableAt = undefined
  a.offReason = undefined
  if (input.notify) a.customers.forEach((c) => (c.notified = true))
  revalidatePath("/admin/areas")
  return { ok: true, message: `Đã bật ${a.name}${n ? ` và gửi thông báo cho ${n} khách đang chờ` : ""}.` }
}

export async function disableArea(input: { code: string; reason: string; note?: string; reenableAt?: string }): Promise<ActionResult> {
  const a = find(input.code)
  if (!a) return { ok: false, error: "Không tìm thấy khu vực." }
  if (!input.reason.trim()) return { ok: false, error: "Vui lòng chọn lý do tắt khu vực." }
  if (input.reenableAt && +new Date(input.reenableAt) <= Date.now()) return { ok: false, error: "Thời điểm tự bật lại phải ở tương lai." }
  a.enabled = false
  a.reenableAt = input.reenableAt || undefined
  a.offReason = input.note ? `${input.reason} – ${input.note}` : input.reason
  revalidatePath("/admin/areas")
  return { ok: true, message: `Đã tắt ${a.name}.` }
}

export async function saveAreaSettings(input: { code: string; offMessage: string; collectPhone: boolean; autoEnable: AutoEnable }): Promise<ActionResult> {
  const a = find(input.code)
  if (!a) return { ok: false, error: "Không tìm thấy khu vực." }
  const u = input.autoEnable
  if (u.minTech < 1 || u.hours < 1 || u.alertBelow < 0) return { ok: false, error: "Giá trị tự động bật không hợp lệ." }
  a.offMessage = input.offMessage.trim()
  a.collectPhone = input.collectPhone
  a.autoEnable = u
  revalidatePath("/admin/areas")
  return { ok: true, message: "Đã lưu thay đổi." }
}

/** Tải danh sách tỉnh/thành cho biểu mẫu Thêm khu vực (chỉ gọi khi mở biểu mẫu). */
export async function loadProvinces(): Promise<{ ok: true; provinces: Province[] } | { ok: false; error: string }> {
  try {
    return { ok: true, provinces: await getProvinces() }
  } catch (e) {
    const slow = e instanceof Error && e.message === "TIMEOUT"
    return { ok: false, error: slow ? "Hệ thống danh mục tỉnh/thành phản hồi quá chậm. Vui lòng thử lại sau." : "Không tải được danh mục tỉnh/thành. Vui lòng thử lại." }
  }
}

/** Tải danh sách phường/xã của một tỉnh cho biểu mẫu Thêm khu vực. */
export async function loadWards(provinceCode: string): Promise<{ ok: true; wards: Ward[] } | { ok: false; error: string }> {
  try {
    return { ok: true, wards: await getWards(provinceCode) }
  } catch {
    return { ok: false, error: "Không tải được danh sách phường/xã. Vui lòng thử lại." }
  }
}

export async function createArea(input: { name: string; city: string; provinceCode: string; wardCode: string }): Promise<ActionResult> {
  const name = input.name.trim()
  if (!input.provinceCode || !input.city) return { ok: false, error: "Vui lòng chọn tỉnh/thành phố." }
  if (!input.wardCode || !name) return { ok: false, error: "Vui lòng chọn phường/xã." }
  if (AREAS.some((a) => a.wardCode === input.wardCode)) return { ok: false, error: "Khu vực này đã tồn tại." }
  AREAS.push({
    code: `NEW-${input.wardCode}`, name, city: input.city, provinceCode: input.provinceCode, wardCode: input.wardCode, wards: 1,
    registered: 0, ready: 0, waiting: 0, orders30d: 0, views7d: 0, enabled: false,
    offMessage: "Hệ thống chưa hỗ trợ khu vực này. Chúng tôi sẽ sớm có mặt để phục vụ quý khách.",
    collectPhone: true, autoEnable: { enabled: true, minTech: 3, hours: 24, alertBelow: 2 },
    areaKm2: 10, pos: { x: 15 + (AREAS.length * 13) % 70, y: 15 + (AREAS.length * 17) % 70 }, techs: [], customers: [],
  })
  revalidatePath("/admin/areas")
  return { ok: true, message: `Đã thêm khu vực ${name} (đang tắt).` }
}