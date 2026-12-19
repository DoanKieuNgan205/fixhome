// app/api/catalog/provinces/route.ts
// Proxy cho GET /provinces (API công khai của backend)
import { NextResponse } from "next/server"
import { backendGet } from "@/lib/api/backend-get"

export async function GET() {
  try {
    const data = await backendGet<unknown>("/provinces")
    return NextResponse.json(data)
  } catch (e) {
    const code = e instanceof Error ? e.message : "SERVER"
    return NextResponse.json({ message: code }, { status: code === "NOT_FOUND" ? 404 : 502 })
  }
}