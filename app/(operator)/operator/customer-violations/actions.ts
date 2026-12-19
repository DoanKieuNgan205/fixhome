"use server"
// app/(operator)/operator/customer-violations/actions.ts
// Xử lý hồ sơ vi phạm. Hiện ghi vào dữ liệu mẫu trong bộ nhớ.
// TODO: khi có API, thay bằng backendPost("/operator/customer-violations/{code}/resolve", ...).
import { revalidatePath } from "next/cache"
import { ME } from "@/lib/operator/mock-support"
import { allCustomers } from "@/lib/operator/mock-customers"
import { allCases } from "@/lib/operator/mock-customer-violations"
import { REASONS, SUSPEND_DAYS, V_KEYS, type ViolationCase, type VType } from "@/lib/operator/customer-violation-types"

export type ActionResult = { ok: true; message: string } | { ok: false; error: string }
const fail = (error: string): ActionResult => ({ ok: false, error })
const find = (code: string) => allCases().find((c) => c.code === code)
const done = (code: string, message: string): ActionResult => {
  revalidatePath("/operator/customer-violations")
  revalidatePath(`/operator/customer-violations/${code}`)
  return { ok: true, message }
}
const open = (c: ViolationCase | undefined) => (!c ? "Không tìm thấy hồ sơ." : c.status !== "pending" ? "Hồ sơ đã được xử lý." : null)

export async function addEvidence(code: string, name: string, bytes: number): Promise<ActionResult> {
  const c = find(code)
  const err = open(c)
  if (err || !c) return fail(err ?? "Không tìm thấy hồ sơ.")
  const ext = name.split(".").pop()?.toLowerCase() ?? ""
  if (!["png", "jpg", "jpeg", "mp3", "m4a", "mp4"].includes(ext)) return fail("Định dạng không hỗ trợ (PNG, JPG, MP3, M4A, MP4).")
  if (bytes > 25 * 1024 * 1024) return fail("Tệp vượt quá 25MB.")
  const size = bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
  c.files.push({ id: `${c.code}-f${Date.now()}`, name: name.slice(0, 80), size, kind: "operator", ext, at: new Date().toISOString() })
  return done(code, "Đã đính kèm minh chứng.")
}

export async function removeEvidence(code: string, id: string): Promise<ActionResult> {
  const c = find(code)
  const err = open(c)
  if (err || !c) return fail(err ?? "Không tìm thấy hồ sơ.")
  const f = c.files.find((x) => x.id === id)
  if (!f) return fail("Không tìm thấy tệp.")
  if (f.kind !== "operator") return fail("Chỉ xóa được tệp do vận hành tải lên.")
  c.files = c.files.filter((x) => x.id !== id)
  return done(code, "Đã gỡ tệp.")
}

export async function resolveCase(input: {
  code: string; type: VType; description: string; kind: "suspend" | "ban"; days: number; autoUnlock: boolean; reason: string; note: string
}): Promise<ActionResult> {
  const c = find(input.code)
  const err = open(c)
  if (err || !c) return fail(err ?? "Không tìm thấy hồ sơ.")
  if (!V_KEYS.includes(input.type)) return fail("Loại vi phạm không hợp lệ.")
  const description = input.description.trim()
  if (description.length < 10) return fail("Mô tả chi tiết cần ít nhất 10 ký tự.")
  if (!(REASONS as readonly string[]).includes(input.reason)) return fail("Vui lòng chọn lý do xử lý chính thức.")
  if (c.files.length === 0) return fail("Cần ít nhất một minh chứng trước khi xử lý.")
  if (input.kind === "suspend" && !(SUSPEND_DAYS as readonly number[]).includes(input.days)) return fail("Thời hạn tạm khóa không hợp lệ.")
  const at = new Date().toISOString()
  c.type = input.type
  c.description = description
  c.status = "resolved"
  c.action = input.kind === "suspend"
    ? { kind: "suspend", days: input.days, until: new Date(Date.now() + input.days * 86400000).toISOString(), autoUnlock: input.autoUnlock, reason: input.reason, note: input.note.trim(), at, by: ME.short }
    : { kind: "ban", autoUnlock: false, reason: input.reason, note: input.note.trim(), at, by: ME.short, approval: "pending" }
  const cust = allCustomers().find((x) => x.code === c.customer.code)
  if (cust) {
    if (input.kind === "suspend") cust.status = "suspended"
    cust.violations.unshift({ reason: input.reason, note: description, at, by: ME.short })
  }
  if (input.kind === "suspend") c.customer.status = "suspended"
  return done(input.code, input.kind === "suspend" ? `Đã tạm khóa tài khoản ${input.days} ngày.` : "Đã gửi đề xuất khóa vĩnh viễn, chờ Giám sát KTV phê duyệt.")
}

export async function dismissCase(code: string, reason: string): Promise<ActionResult> {
  const c = find(code)
  const err = open(c)
  if (err || !c) return fail(err ?? "Không tìm thấy hồ sơ.")
  if (reason.trim().length < 5) return fail("Vui lòng nhập lý do bác bỏ (ít nhất 5 ký tự).")
  c.status = "resolved"
  c.action = { kind: "dismiss", autoUnlock: false, reason: reason.trim(), note: "", at: new Date().toISOString(), by: ME.short }
  return done(code, "Đã bác bỏ hồ sơ.")
}