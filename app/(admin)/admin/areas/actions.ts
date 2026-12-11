"use server"
// app/(admin)/admin/areas/actions.ts
import { revalidatePath } from "next/cache"
import { getProvinces, getWards, type Province, type Ward } from "@/lib/api/administrative-read"
import type { AutoEnable } from "@/lib/admin/area-types"
import { AreaApiError, WARD_CODE, fetchArea, setAreaActive } from "@/lib/admin/operating-areas-api"

export type ActionResult = { ok: true; message: string } | { ok: false; error: string }

function errMsg(e: unknown): string {
  if (e instanceof AreaApiError) {
    if (e.status === 401 || e.status === 403) return "Chỉ tài khoản ADMIN mới thực hiện được thao tác này."
    if (e.status === 404) return "Không tìm thấy khu vực."
    if (e.detail) return `${e.detail} (mã lỗi ${e.status})`
  }
  return "Không thực hiện được, vui lòng thử lại."
}

export async function enableArea(input: { code: string; reason: string; notify: boolean; channel: "sms" | "zns" | "app" }): Promise<ActionResult> {
  if (!WARD_CODE.test(input.code)) return { ok: false, error: "Mã khu vực không hợp lệ." }
  if (!input.reason.trim()) return { ok: false, error: "Vui lòng nhập lý do bật khu vực." }
  try {
    const a = await setAreaActive(input.code, true)
    revalidatePath("/admin/areas")
    // TODO: backend chưa có API lưu lý do và gửi thông báo cho khách đang chờ
    return { ok: true, message: `Đã bật nhận đơn mới tại ${a.full_name || a.name}.${input.notify ? " (Chưa gửi thông báo: backend chưa hỗ trợ.)" : ""}` }
  } catch (e) {
    return { ok: false, error: errMsg(e) }
  }
}

export async function disableArea(input: { code: string; reason: string; note?: string; reenableAt?: string }): Promise<ActionResult> {
  if (!WARD_CODE.test(input.code)) return { ok: false, error: "Mã khu vực không hợp lệ." }
  if (!input.reason.trim()) return { ok: false, error: "Vui lòng chọn lý do tắt khu vực." }
  if (input.reenableAt && +new Date(input.reenableAt) <= Date.now()) return { ok: false, error: "Thời điểm tự bật lại phải ở tương lai." }
  try {
    const a = await setAreaActive(input.code, false)
    revalidatePath("/admin/areas")
    // TODO: backend chưa lưu lý do tắt và chưa hỗ trợ hẹn giờ tự bật lại
    return { ok: true, message: `Đã tắt ${a.full_name || a.name}.${input.reenableAt ? " Lưu ý: chưa có tự bật lại theo hẹn giờ, hãy bật thủ công." : ""}` }
  } catch (e) {
    return { ok: false, error: errMsg(e) }
  }
}

export async function saveAreaSettings(input: { code: string; offMessage: string; collectPhone: boolean; autoEnable: AutoEnable }): Promise<ActionResult> {
  const u = input.autoEnable
  if (u.minTech < 1 || u.hours < 1 || u.alertBelow < 0) return { ok: false, error: "Giá trị tự động bật không hợp lệ." }
  // TODO: backend chưa có API lưu cấu hình khu vực
  return { ok: false, error: "Backend chưa hỗ trợ lưu cấu hình khu vực." }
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
  if (!input.provinceCode || !input.city) return { ok: false, error: "Vui lòng chọn tỉnh/thành phố." }
  if (!input.wardCode || !input.name.trim()) return { ok: false, error: "Vui lòng chọn phường/xã." }
  if (!WARD_CODE.test(input.wardCode)) return { ok: false, error: "Mã phường/xã không hợp lệ." }
  // Backend không có API tạo khu vực mới, chỉ kiểm tra xem phường này đã có trong danh sách chưa
  try {
    const a = await fetchArea(input.wardCode)
    return { ok: false, error: `${a.full_name || a.name} đã có trong danh sách (đang ${a.is_active ? "bật" : "tắt"}). Hãy bật/tắt ở bảng khu vực.` }
  } catch (e) {
    if (e instanceof AreaApiError && e.status === 404) {
      return { ok: false, error: "Backend chưa hỗ trợ thêm khu vực mới (phường/xã này chưa có trong danh sách khu vực)." }
    }
    return { ok: false, error: errMsg(e) }
  }
}