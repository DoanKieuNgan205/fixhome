import { NextResponse } from "next/server"

export async function POST(request: Request) {
  const base = process.env.API_BASE_URL
  const { email } = await request.json()
  if (!base || !email) return NextResponse.json({ error: "VALIDATION" }, { status: 400 })

  try {
    const res = await fetch(`${base}/auth/password/forgot`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    })
    return NextResponse.json({ ok: res.ok }, { status: res.ok ? 200 : res.status })
  } catch {
    return NextResponse.json({ error: "NETWORK" }, { status: 502 })
  }
}