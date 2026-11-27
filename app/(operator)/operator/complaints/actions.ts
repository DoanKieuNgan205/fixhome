"use server"
// app/(operator)/operator/complaints/actions.ts
// Thao tác xử lý khiếu nại. Hiện ghi vào dữ liệu mẫu trong bộ nhớ.
// TODO: khi có API, thay thân hàm bằng backendPost/backendPatch("/operator/complaints/...").
import { revalidatePath } from "next/cache"
import { ME } from "@/lib/operator/mock-support"
import { allComplaints } from "@/lib/operator/mock-complaints"
import type { Complaint, Tone } from "@/lib/operator/complaint-types"

export type ActionResult = { ok: true; message: string } | { ok: false; error: string }
const fail = (error: string): ActionResult => ({ ok: false, error })

const find = (code: string) => allComplaints().find((c) => c.code === code)
function step(c: Complaint, label: string, actor: string, tone: Tone) {
  const at = new Date().toISOString()
  c.history.push({ id: `${c.code}-h${c.history.length + 1}-${Date.now()}`, label, actor, at, tone })
  c.updatedAt = at
}
function done(c: Complaint, message: string): ActionResult {
  revalidatePath("/operator/complaints")
  revalidatePath(`/operator/complaints/${c.code}`)
  return { ok: true, message }
}
function mustOwn(c: Complaint | undefined): string | null {
  if (!c) return "Không tìm thấy khiếu nại."
  if (c.status === "resolved") return "Khiếu nại đã có kết luận."
  if (!c.assignee) return "Hãy nhận xử lý khiếu nại trước."
  if (c.assignee.id !== ME.id) return `Khiếu nại đang do ${c.assignee.short} xử lý.`
  return null
}

export async function claimComplaint(code: string): Promise<ActionResult> {
  const c = find(code)
  if (!c) return fail("Không tìm thấy khiếu nại.")
  if (c.status === "resolved") return fail("Khiếu nại đã có kết luận.")
  if (c.assignee) return fail(c.assignee.id === ME.id ? "Bạn đã nhận khiếu nại này." : `Khiếu nại đang do ${c.assignee.short} xử lý.`)
  c.assignee = ME
  c.status = "in_progress"
  step(c, "Nhận xử lý khiếu nại", ME.short, "orange")
  return done(c, "Đã nhận xử lý khiếu nại.")
}

export async function addNote(code: string, text: string): Promise<ActionResult> {
  const c = find(code)
  const err = mustOwn(c)
  if (err || !c) return fail(err ?? "Không tìm thấy khiếu nại.")
  const t = text.trim()
  if (!t) return fail("Vui lòng nhập nội dung ghi chú.")
  if (t.length > 1000) return fail("Ghi chú không được vượt quá 1000 ký tự.")
  c.notes.push({ id: `${c.code}-n${c.notes.length + 1}-${Date.now()}`, author: ME.name, text: t, at: new Date().toISOString() })
  step(c, "Thêm ghi chú nội bộ", ME.short, "amber")
  return done(c, "Đã lưu ghi chú nội bộ.")
}

export async function requestEvidence(code: string, from: "customer" | "technician" | "both"): Promise<ActionResult> {
  const c = find(code)
  const err = mustOwn(c)
  if (err || !c) return fail(err ?? "Không tìm thấy khiếu nại.")
  const who = from === "both" ? "cả hai bên" : from === "customer" ? "khách hàng" : "kỹ thuật viên"
  step(c, `Yêu cầu ${who} bổ sung bằng chứng`, ME.short, "purple")
  c.notes.push({ id: `${c.code}-n${c.notes.length + 1}-${Date.now()}`, author: "Hệ thống tự động", system: true, at: new Date().toISOString(), text: `Đã gửi thông báo yêu cầu ${who} bổ sung bằng chứng qua ứng dụng.` })
  return done(c, `Đã gửi yêu cầu bổ sung bằng chứng tới ${who}.`)
}

export async function saveDraft(code: string, text: string): Promise<ActionResult> {
  const c = find(code)
  const err = mustOwn(c)
  if (err || !c) return fail(err ?? "Không tìm thấy khiếu nại.")
  c.draft = text
  return done(c, "Đã lưu nháp biên bản.")
}

export async function concludeComplaint(input: { code: string; text: string; notify: boolean }): Promise<ActionResult> {
  const c = find(input.code)
  const err = mustOwn(c)
  if (err || !c) return fail(err ?? "Không tìm thấy khiếu nại.")
  const text = input.text.trim()
  if (text.length < 20) return fail("Nội dung kết luận cần ít nhất 20 ký tự.")
  if (text.length > 3000) return fail("Nội dung kết luận không được vượt quá 3000 ký tự.")
  const at = new Date().toISOString()
  c.status = "resolved"
  c.draft = undefined
  c.conclusion = { text, notified: input.notify, at, by: ME.short }
  step(c, "Lưu kết luận", ME.short, "green")
  if (input.notify) step(c, "Gửi thông báo kết quả", "Hệ thống", "blue")
  return done(c, input.notify ? "Đã lưu kết luận và gửi thông báo cho hai bên." : "Đã lưu kết luận.")
}

export async function transferToAdmin(code: string, reason: string): Promise<ActionResult> {
  const c = find(code)
  const err = mustOwn(c)
  if (err || !c) return fail(err ?? "Không tìm thấy khiếu nại.")
  const why = reason.trim()
  if (why.length < 5) return fail("Vui lòng nhập lý do chuyển admin (ít nhất 5 ký tự).")
  c.escalated = true
  c.notes.push({ id: `${c.code}-n${c.notes.length + 1}-${Date.now()}`, author: ME.name, text: `Chuyển admin: ${why}`, at: new Date().toISOString() })
  step(c, `Chuyển admin: ${why}`, ME.short, "purple")
  return done(c, "Đã chuyển khiếu nại cho admin.")
}