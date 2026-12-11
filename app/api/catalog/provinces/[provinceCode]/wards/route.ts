// app/api/catalog/provinces/[provinceCode]/wards/route.ts
// Proxy cho GET /provinces/{provinceCode}/wards (API công khai của backend)
import { NextResponse } from "next/server"
import { backendGet } from "@/lib/api/backend-get"

export async function GET(_req: Request, { params }: { params: Promise<{ provinceCode: string }> }) {
  const { provinceCode } = await params
  // Mã tỉnh là chuỗi số (ví dụ "48"), chặn mọi ký tự khác trước khi ghép vào đường dẫn
  if (!/^\d{1,3}$/.test(provinceCode)) return NextResponse.json({ message: "NOT_FOUND" }, { status: 404 })
  try {
    const data = await backendGet<unknown>(`/provinces/${provinceCode}/wards`)
    return NextResponse.json(data)
  } catch (e) {
    const code = e instanceof Error ? e.message : "SERVER"
    return NextResponse.json({ message: code }, { status: code === "NOT_FOUND" ? 404 : 502 })
  }
}