import type { NextRequest } from "next/server"
import { proxy } from "@/lib/api/backend"

const BASE = "/operator/new-device-requests"
const GET_OK = [/^$/, /^\d+$/]
const POST_OK = [/^\d+\/approve$/, /^\d+\/reject$/]
const STATUS_OK = /^[A-Za-z_]{1,30}$/

type Ctx = { params: Promise<{ path?: string[] }> }

const fail = (status: number, error: string, message: string) => Response.json({ error, message }, { status })
const subPath = async (ctx: Ctx) => ((await ctx.params).path ?? []).join("/")

export async function GET(req: NextRequest, ctx: Ctx) {
  const sub = await subPath(ctx)
  if (!GET_OK.some((r) => r.test(sub))) return fail(404, "NOT_FOUND", "Không tìm thấy.")

  const qs = new URLSearchParams()
  if (sub === "") {
    const sp = req.nextUrl.searchParams
    const status = sp.get("status")
    if (status && STATUS_OK.test(status)) qs.set("status", status)
    const page = Number(sp.get("page") ?? 0)
    qs.set("page", String(Number.isInteger(page) && page >= 0 ? page : 0))
    const size = Number(sp.get("size") ?? 20)
    qs.set("size", String(Number.isInteger(size) ? Math.min(100, Math.max(1, size)) : 20))
  }
  const q = qs.toString()
  return proxy(`${BASE}${sub ? `/${sub}` : ""}${q ? `?${q}` : ""}`, "GET")
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const sub = await subPath(ctx)
  if (!POST_OK.some((r) => r.test(sub))) return fail(404, "NOT_FOUND", "Không tìm thấy.")

  let body: string | undefined
  if (sub.endsWith("/reject")) {
    let parsed: unknown
    try {
      parsed = await req.json()
    } catch {
      return fail(400, "VALIDATION", "Dữ liệu không hợp lệ.")
    }
    const raw = (parsed as { reason?: unknown } | null)?.reason
    const reason = typeof raw === "string" ? raw.trim() : ""
    if (!reason || reason.length > 1000) return fail(400, "VALIDATION", "Lý do từ chối không hợp lệ.")
    body = JSON.stringify({ reason })
  }
  // approve: API không nhận body
  return proxy(`${BASE}/${sub}`, "POST", body)
}