// Chuyển tiếp 3 endpoint xác thực tài khoản ngân hàng của KTV (ADMIN hoặc OPERATOR).
//   GET  /api/operator/bank-accounts/pending-verification?page=0&page_size=20
//   POST /api/operator/bank-accounts/{technicianId}/{bankAccountId}/verify
//   POST /api/operator/bank-accounts/{technicianId}/{bankAccountId}/revoke-verification
import { NextRequest, NextResponse } from "next/server"
import { proxy } from "@/lib/api/backend"

type Ctx = { params: Promise<{ path?: string[] }> }

const ID = "[A-Za-z0-9_-]+"
const POST_RE = new RegExp(`^(${ID})/(${ID})/(verify|revoke-verification)$`)

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })
const nonEmpty = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0

const intParam = (v: string | null, def: number, min: number, max: number) => {
  if (v === null || v === "") return def
  const n = Number(v)
  return Number.isInteger(n) && n >= min && n <= max ? n : def
}

export async function GET(req: NextRequest, ctx: Ctx) {
  const sub = ((await ctx.params).path ?? []).join("/")
  if (sub !== "pending-verification") return fail("NOT_FOUND", 404)
  const sp = req.nextUrl.searchParams
  const page = intParam(sp.get("page"), 0, 0, 100_000) // bắt đầu từ 0
  const size = intParam(sp.get("page_size"), 20, 1, 100)
  return proxy(`/operator/bank-accounts/pending-verification?page=${page}&page_size=${size}`, "GET")
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const m = POST_RE.exec(((await ctx.params).path ?? []).join("/"))
  if (!m) return fail("NOT_FOUND", 404)
  const [, technicianId, bankAccountId, action] = m

  const raw = (await req.json().catch(() => null)) as Record<string, unknown> | null
  if (!raw || typeof raw !== "object") return fail("VALIDATION", 400)

  let body: Record<string, string>
  if (action === "verify") {
    const { bank_code, account_number, account_holder, source, evidence } = raw
    if (![bank_code, account_number, account_holder, source].every(nonEmpty)) return fail("VALIDATION", 400)
    body = {
      bank_code: (bank_code as string).trim(),
      account_number: (account_number as string).trim(),
      account_holder: (account_holder as string).trim(),
      source: (source as string).trim(),
      ...(nonEmpty(evidence) ? { evidence: evidence.trim() } : {}),
    }
  } else {
    const { reason } = raw
    if (!nonEmpty(reason) || reason.trim().length > 500) return fail("VALIDATION", 400)
    body = { reason: reason.trim() }
  }

  // Không log body ở đây: chứa số tài khoản đầy đủ
  return proxy(
    `/operator/technicians/${encodeURIComponent(technicianId)}/bank-accounts/${encodeURIComponent(bankAccountId)}/${action}`,
    "POST",
    body,
  )
}