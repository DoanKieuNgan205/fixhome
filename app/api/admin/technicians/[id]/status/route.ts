import { proxy } from "@/lib/api/backend"

type Ctx = { params: Promise<{ id: string }> }

const ALLOWED = new Set(["active", "suspended"])
const fail = (status: number, error: string, message: string) =>
  Response.json({ error, message }, { status })

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params
  if (!/^\d+$/.test(id)) return fail(400, "VALIDATION", "Mã kỹ thuật viên không hợp lệ.")

  let body: { status?: unknown; reason?: unknown } | null
  try {
    body = await req.json()
  } catch {
    return fail(400, "VALIDATION", "Dữ liệu không hợp lệ.")
  }
  const status = typeof body?.status === "string" ? body.status : ""
  const reason = typeof body?.reason === "string" ? body.reason.trim() : ""
  if (!ALLOWED.has(status)) return fail(400, "VALIDATION", "Trạng thái không hợp lệ.")
  if (reason.length < 3 || reason.length > 500) return fail(400, "VALIDATION", "Lý do phải từ 3 đến 500 ký tự.")

  return proxy(`/admin/technicians/${id}/status`, "PATCH", { status, reason })
}