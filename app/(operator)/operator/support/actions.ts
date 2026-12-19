"use server"
// app/(operator)/operator/support/actions.ts
// Các thao tác xử lý yêu cầu hỗ trợ. Hiện ghi vào dữ liệu mẫu trong bộ nhớ.
// TODO: khi có API, thay thân hàm bằng backendPost/backendPatch("/operator/support-tickets/...").
import { revalidatePath } from "next/cache"
import { allTickets, ME } from "@/lib/operator/mock-support"
import {
  ISSUE_KEYS, RESULT_KEYS, RESULT_LABEL, type Attachment, type IssueKey, type ResultKey, type Tone, type Ticket,
} from "@/lib/operator/support-types"

export type ActionResult = { ok: true; message: string } | { ok: false; error: string }
const fail = (error: string): ActionResult => ({ ok: false, error })

function find(code: string) {
  return allTickets().find((t) => t.code === code)
}
function step(t: Ticket, label: string, actor: string, tone: Tone) {
  const at = new Date().toISOString()
  t.history.push({ id: `${t.code}-h${t.history.length + 1}-${Date.now()}`, label, actor, at, tone })
  t.updatedAt = at
}
function done(t: Ticket, message: string): ActionResult {
  revalidatePath("/operator/support")
  revalidatePath(`/operator/support/${t.code}`)
  return { ok: true, message }
}
/** Kiểm tra yêu cầu còn mở và do chính mình xử lý. */
function mustOwn(t: Ticket | undefined): string | null {
  if (!t) return "Không tìm thấy yêu cầu."
  if (t.status === "closed") return "Yêu cầu đã được đóng."
  if (!t.assignee) return "Hãy nhận xử lý yêu cầu trước."
  if (t.assignee.id !== ME.id) return `Yêu cầu đang do ${t.assignee.short} xử lý.`
  return null
}

export async function claimTicket(code: string): Promise<ActionResult> {
  const t = find(code)
  if (!t) return fail("Không tìm thấy yêu cầu.")
  if (t.status === "closed") return fail("Yêu cầu đã được đóng.")
  if (t.assignee && t.assignee.id !== ME.id) return fail(`Yêu cầu đang do ${t.assignee.short} xử lý.`)
  if (t.assignee) return fail("Bạn đã nhận yêu cầu này.")
  t.assignee = ME
  t.status = "in_progress"
  step(t, "Nhận xử lý", ME.short, "orange")
  return done(t, "Đã nhận xử lý yêu cầu.")
}

export async function sendMessage(input: {
  code: string; kind: "reply" | "note"; text: string; attachment?: Attachment; waitCustomer?: boolean
}): Promise<ActionResult> {
  const t = find(input.code)
  const err = mustOwn(t)
  if (err || !t) return fail(err ?? "Không tìm thấy yêu cầu.")
  const text = input.text.trim()
  if (!text && !input.attachment) return fail("Vui lòng nhập nội dung.")
  if (text.length > 2000) return fail("Nội dung không được vượt quá 2000 ký tự.")
  const at = new Date().toISOString()
  t.messages.push({
    id: `${t.code}-m${t.messages.length + 1}-${Date.now()}`,
    kind: input.kind === "note" ? "note" : "staff",
    author: ME.name, authorRole: "KTV Điều phối", text, at, attachment: input.attachment,
  })
  if (input.kind === "note") {
    step(t, "Ghi chú nội bộ", ME.short, "amber")
  } else {
    step(t, "Phản hồi khách", ME.short, "green")
    if (input.waitCustomer) t.status = "waiting_customer"
  }
  return done(t, input.kind === "note" ? "Đã lưu ghi chú nội bộ." : "Đã gửi phản hồi cho khách.")
}

export async function transferToAdmin(code: string, reason: string): Promise<ActionResult> {
  const t = find(code)
  const err = mustOwn(t)
  if (err || !t) return fail(err ?? "Không tìm thấy yêu cầu.")
  const why = reason.trim()
  if (why.length < 5) return fail("Vui lòng nhập lý do chuyển admin (ít nhất 5 ký tự).")
  t.escalated = true
  t.messages.push({ id: `${t.code}-m${t.messages.length + 1}-${Date.now()}`, kind: "note", author: ME.name, text: `Chuyển admin: ${why}`, at: new Date().toISOString() })
  step(t, `Chuyển admin ${why}`, ME.short, "purple")
  return done(t, "Đã chuyển yêu cầu cho admin.")
}

export async function closeTicket(input: { code: string; issue: IssueKey; result: ResultKey | ""; note: string }): Promise<ActionResult> {
  const t = find(input.code)
  const err = mustOwn(t)
  if (err || !t) return fail(err ?? "Không tìm thấy yêu cầu.")
  if (!ISSUE_KEYS.includes(input.issue)) return fail("Loại vấn đề không hợp lệ.")
  if (!input.result || !RESULT_KEYS.includes(input.result)) return fail("Vui lòng chọn kết quả xử lý.")
  const note = input.note.trim()
  if (note.length < 5) return fail("Vui lòng ghi nội dung xử lý (ít nhất 5 ký tự).")
  const at = new Date().toISOString()
  t.issue = input.issue
  t.status = "closed"
  t.resolution = { result: input.result, note, at, by: ME.short }
  if (input.result === "escalated") t.escalated = true
  step(t, "Gửi kết quả cho khách", "Hệ thống", "blue")
  step(t, "Đóng yêu cầu", ME.short, "green")
  return done(t, `Đã đóng yêu cầu · Kết quả: ${RESULT_LABEL[input.result]}.`)
}

export async function reopenTicket(code: string): Promise<ActionResult> {
  const t = find(code)
  if (!t) return fail("Không tìm thấy yêu cầu.")
  if (t.status !== "closed") return fail("Yêu cầu chưa được đóng.")
  t.status = "in_progress"
  t.assignee = ME
  t.resolution = undefined
  step(t, "Mở lại yêu cầu", ME.short, "orange")
  return done(t, "Đã mở lại yêu cầu.")
}