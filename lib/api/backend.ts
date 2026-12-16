import "server-only"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { COOKIE } from "@/lib/auth/config"
import { refreshSession, RefreshError } from "@/lib/auth/refresh"
import { clearSessionCookies, setSessionCookies, type SessionTokens } from "@/lib/auth/session"

const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status })

export async function proxy(
  path: string,
  method: string,
  body?: unknown,
  extraHeaders?: Record<string, string>,
) {
  const base = process.env.API_BASE_URL
  if (!base) return fail("SERVER", 500)

  const store = await cookies()
  let token = store.get(COOKIE.access)?.value
  const refreshToken = store.get(COOKIE.refresh)?.value
  let refreshed: SessionTokens | undefined

  const finish = (response: NextResponse) => {
    response.headers.set("Cache-Control", "no-store")
    if (response.status === 401) clearSessionCookies(response)
    else if (refreshed) {
      setSessionCookies(response, refreshed, store.get(COOKIE.remember)?.value === "1")
    }
    return response
  }

  const renew = async () => {
    if (!refreshToken) throw new RefreshError(401, "UNAUTHORIZED")
    refreshed = await refreshSession(refreshToken)
    token = refreshed.access_token
  }

  let res: Response
  try {
    if (!token) await renew()

    const send = () => fetch(`${base}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...extraHeaders,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    })
    res = await send()
    // Retry once only, including mutations rejected by authentication.
    if (res.status === 401 && !refreshed) {
      await renew()
      res = await send()
    }
  } catch (error) {
    if (error instanceof RefreshError) return finish(fail(error.message, error.status))
      console.error(`[proxy NETWORK] ${method} ${base}${path}`, error)
      return finish(fail("NETWORK", 502))
  }

  // Lấy lời nhắn + chi tiết thật từ backend để biết chính xác lý do lỗi
  const readError = async () => {
    const raw = await res.clone().text().catch(() => "")
    let json: Record<string, unknown> | null = null
    try { json = raw ? JSON.parse(raw) : null } catch { json = null }
    const m = json && (json.message ?? json.detail ?? json.error_description ?? json.title)
    console.error(`[proxy] ${method} ${path} -> ${res.status}`, raw)
    return { message: m ? String(m) : undefined, details: json }
  }
  const failDetail = async (error: string, status: number) => {
    const { message, details } = await readError()
    return NextResponse.json({ error, message, details }, { status })
  }

  if (res.status === 401) return finish(fail("UNAUTHORIZED", 401))
  if (res.status === 403) return finish(fail("FORBIDDEN", 403))
  if (res.status === 404) return finish(await failDetail("NOT_FOUND", 404))
  if (res.status === 409) return finish(await failDetail("CONFLICT", 409))
  if (res.status === 400) return finish(await failDetail("VALIDATION", 400))
  if (res.status === 422) return finish(await failDetail("VALIDATION", 422))
  if (!res.ok) return finish(await failDetail("SERVER", 502))
  //if (!res.ok) return finish(fail("SERVER", 502))
    // Endpoint trả ảnh (vd VietQR PNG): chuyển tiếp nguyên bản nhị phân, không đọc như JSON
  const type = res.headers.get("content-type") ?? ""
  if (type.startsWith("image/")) {
    const buf = await res.arrayBuffer()
    return finish(new NextResponse(buf, { status: res.status, headers: { "Content-Type": type } }))
  }
  const data = await res.json().catch(() => null)
  return finish(data === null
    ? new NextResponse(null, { status: res.status })
    : NextResponse.json(data, { status: res.status }))
}