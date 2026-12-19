"use server"
// app/(operator)/operator/customers/actions.ts
// TODO: khi có API, thay thân hàm bằng backendPost/backendGet; việc xem số/email đầy đủ cần ghi nhật ký kiểm toán.
import { revalidatePath } from "next/cache"
import { ME } from "@/lib/operator/mock-support"
import { allCustomers } from "@/lib/operator/mock-customers"

export type ActionResult = { ok: true; message: string } | { ok: false; error: string }
const fail = (error: string): ActionResult => ({ ok: false, error })
const find = (code: string) => allCustomers().find((c) => c.code === code)

export async function revealContact(code: string): Promise<{ ok: true; phone: string; email: string } | { ok: false; error: string }> {
  const c = find(code)
  if (!c) return { ok: false, error: "Không tìm thấy khách hàng." }
  return { ok: true, phone: c.phone, email: c.email }
}

export async function addCustomerNote(code: string, text: string): Promise<ActionResult> {
  const c = find(code)
  if (!c) return fail("Không tìm thấy khách hàng.")
  const t = text.trim()
  if (!t) return fail("Vui lòng nhập nội dung ghi chú.")
  if (t.length > 1000) return fail("Ghi chú không được vượt quá 1000 ký tự.")
  c.notes.unshift({ id: `${c.code}-n${Date.now()}`, author: ME.name, text: t, at: new Date().toISOString() })
  revalidatePath("/operator/customers")
  return { ok: true, message: "Đã lưu ghi chú nội bộ." }
}

export const VIOLATION_REASONS = ["Hủy đơn sát giờ nhiều lần", "Thái độ không phù hợp với KTV", "Không thanh toán", "Báo cáo sai sự thật / lạm dụng khiếu nại", "Khác"] as const

export async function recordViolation(code: string, reason: string, note: string): Promise<ActionResult> {
  const c = find(code)
  if (!c) return fail("Không tìm thấy khách hàng.")
  if (!(VIOLATION_REASONS as readonly string[]).includes(reason)) return fail("Vui lòng chọn lý do vi phạm.")
  if (note.trim().length < 5) return fail("Vui lòng mô tả vi phạm (ít nhất 5 ký tự).")
  c.violations.unshift({ reason, note: note.trim(), at: new Date().toISOString(), by: ME.short })
  revalidatePath("/operator/customers")
  return { ok: true, message: "Đã ghi nhận vi phạm. Hồ sơ được đưa vào danh sách chờ xử lý tài khoản vi phạm." }
}