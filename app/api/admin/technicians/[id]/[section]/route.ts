import { NextResponse, type NextRequest } from "next/server"
import {
  getTechnicianAudit, getTechnicianDebt, getTechnicianPerformance,
} from "@/lib/api/technician-extra-read"

type Ctx = { params: Promise<{ id: string; section: string }> }

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/
const fail = (status: number, error: string, message: string) =>
  NextResponse.json({ error, message }, { status })

export async function GET(req: NextRequest, ctx: Ctx) {
  const { id, section } = await ctx.params
  if (!/^\d+$/.test(id)) return fail(400, "VALIDATION", "Mã kỹ thuật viên không hợp lệ.")

  const sp = req.nextUrl.searchParams
  const page = Math.max(1, Number(sp.get("page")) || 1)
  const size = Math.min(100, Math.max(1, Number(sp.get("page_size")) || 20))

  try {
    if (section === "performance") {
      const from = sp.get("from") ?? ""
      const to = sp.get("to") ?? ""
      return NextResponse.json(
        await getTechnicianPerformance(id, {
          from: ISO_DAY.test(from) ? from : undefined,
          to: ISO_DAY.test(to) ? to : undefined,
        }),
      )
    }
    if (section === "debt") return NextResponse.json(await getTechnicianDebt(id, page, size))
    if (section === "audit") return NextResponse.json(await getTechnicianAudit(id, page, size))
    return fail(404, "NOT_FOUND", "Không tìm thấy.")
  } catch (e) {
    const code = e instanceof Error ? e.message : "SERVER"
    if (code === "NOT_FOUND") return fail(404, code, "Không tìm thấy kỹ thuật viên.")
    if (code === "FORBIDDEN") return fail(403, code, "Bạn không có quyền xem dữ liệu này.")
    if (code === "UNAUTHORIZED") return fail(401, code, "Phiên đăng nhập đã hết hạn.")
    return fail(500, "SERVER", "Không tải được dữ liệu. Vui lòng thử lại.")
  }
}