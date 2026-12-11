// app/api/catalog/categories/[categoryId]/device-types/route.ts
// Proxy cho GET /service-categories/{categoryId}/device-types (API công khai của backend)
import { NextResponse } from "next/server"
import { backendGet } from "@/lib/api/backend-get"

export async function GET(req: Request, { params }: { params: Promise<{ categoryId: string }> }) {
  const { categoryId } = await params
  const id = Number(categoryId)
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ message: "NOT_FOUND" }, { status: 404 })

  const q = new URL(req.url).searchParams.get("q")?.trim()
  try {
    const data = await backendGet<unknown>(
      `/service-categories/${id}/device-types${q ? `?q=${encodeURIComponent(q)}` : ""}`,
    )
    return NextResponse.json(data)
  } catch (e) {
    const code = e instanceof Error ? e.message : "SERVER"
    return NextResponse.json({ message: code }, { status: code === "NOT_FOUND" ? 404 : 502 })
  }
}