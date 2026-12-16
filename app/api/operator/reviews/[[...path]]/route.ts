// app/api/operator/reviews/[[...path]]/route.ts
// Route chuyển tiếp GET /operator/reviews và GET /operator/reviews/{reviewId}
// dùng hàm proxy có sẵn của dự án (token, refresh token, mã lỗi).
import { NextRequest, NextResponse } from "next/server"
import { proxy } from "@/lib/api/backend"

type Ctx = { params: Promise<{ path?: string[] }> }

// Chỉ cho đi qua đúng 2 đường dẫn có trong Swagger: danh sách và chi tiết theo id số
const GET_OK = [/^$/, /^\d+$/]

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function GET(req: NextRequest, ctx: Ctx) {
  const segments = (await ctx.params).path ?? []
  if (segments.some((s) => !s || s === ".." || s.includes("/"))) return fail("VALIDATION", 400)

  const sub = segments.join("/")
  if (!GET_OK.some((re) => re.test(sub))) return fail("NOT_FOUND", 404)

  // proxy ghép API_BASE_URL + path, nên query string đi kèm trong path
  const path = `/operator/reviews${segments.length ? `/${segments.map(encodeURIComponent).join("/")}` : ""}${req.nextUrl.search}`
  return proxy(path, "GET")
}