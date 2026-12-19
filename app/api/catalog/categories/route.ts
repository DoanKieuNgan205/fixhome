// app/api/catalog/categories/route.ts
// Proxy cho GET /service-categories (API công khai của backend)
import { NextResponse } from "next/server"
import { backendGet } from "@/lib/api/backend-get"

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim()
  try {
    const data = await backendGet<unknown>(`/service-categories${q ? `?q=${encodeURIComponent(q)}` : ""}`)
    return NextResponse.json(data)
  } catch (e) {
    const code = e instanceof Error ? e.message : "SERVER"
    return NextResponse.json({ message: code }, { status: code === "NOT_FOUND" ? 404 : 502 })
  }
}