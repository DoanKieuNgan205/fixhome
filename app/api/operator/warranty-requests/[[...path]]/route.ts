// Chuyển tiếp các endpoint bảo hành của nhân viên vận hành (ADMIN hoặc OPERATOR).
import { NextRequest, NextResponse } from "next/server"
import { proxy } from "@/lib/api/backend"

type Ctx = { params: Promise<{ path?: string[] }> }

const ID = "[A-Za-z0-9_-]+"
const GET_OK = [/^$/, new RegExp(`^${ID}$`), new RegExp(`^${ID}/payout$`)]
const POST_OK = [new RegExp(`^${ID}/(assign|close|payout/confirm)$`)]

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

async function forward(req: NextRequest, ctx: Ctx, method: "GET" | "POST") {
  const segments = (await ctx.params).path ?? []
  if (segments.some((s) => !s || s === ".." || s.includes("/"))) return fail("VALIDATION", 400)

  const sub = segments.join("/")
  if (!(method === "GET" ? GET_OK : POST_OK).some((re) => re.test(sub))) return fail("NOT_FOUND", 404)

  let path = `/operator/warranty-requests${segments.length ? `/${segments.map(encodeURIComponent).join("/")}` : ""}`

  if (method === "GET" && sub === "") {
    const sp = req.nextUrl.searchParams
    const qs = new URLSearchParams()
    for (const k of ["page", "page_size"]) {
      const v = sp.get(k)
      if (v && /^\d{1,6}$/.test(v)) qs.set(k, v)
    }
    const status = sp.get("status")
    if (status && /^[A-Z_]{1,40}$/.test(status)) qs.set("status", status)
    if ([...qs].length) path += `?${qs}`
  }

  let body: unknown
  if (method === "POST") {
    const text = await req.text()
    if (text.length > 10_000) return fail("VALIDATION", 400)
    try {
      body = text ? JSON.parse(text) : {}
    } catch {
      return fail("VALIDATION", 400)
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) return fail("VALIDATION", 400)
  }

  return proxy(path, method, body)
}

export const GET = (req: NextRequest, ctx: Ctx) => forward(req, ctx, "GET")
export const POST = (req: NextRequest, ctx: Ctx) => forward(req, ctx, "POST")