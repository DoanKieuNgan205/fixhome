// Chuyển tiếp 4 endpoint rút tiền của admin. Chỉ cho đi qua đúng các đường dẫn trong tài liệu.
import { NextRequest, NextResponse } from "next/server"
import { proxy } from "@/lib/api/backend"

type Ctx = { params: Promise<{ path?: string[] }> }

const ID = "[A-Za-z0-9_-]+"
const GET_OK = [/^$/, new RegExp(`^${ID}$`)]
const POST_OK = [new RegExp(`^${ID}/(vietqr|confirm-transfer)$`)]

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

async function forward(req: NextRequest, ctx: Ctx, method: "GET" | "POST") {
  const segments = (await ctx.params).path ?? []
  if (segments.some((s) => !s || s === ".." || s.includes("/"))) return fail("VALIDATION", 400)

  const sub = segments.join("/")
  if (!(method === "GET" ? GET_OK : POST_OK).some((re) => re.test(sub))) return fail("NOT_FOUND", 404)

  const path =
    `/admin/wallet/withdrawals${segments.length ? `/${segments.map(encodeURIComponent).join("/")}` : ""}` +
    (method === "GET" ? req.nextUrl.search : "")
  return proxy(path, method) // cả hai POST không có body
}

export const GET = (req: NextRequest, ctx: Ctx) => forward(req, ctx, "GET")
export const POST = (req: NextRequest, ctx: Ctx) => forward(req, ctx, "POST")