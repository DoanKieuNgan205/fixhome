// app/api/catalog/wards/[wardCode]/route.ts
// Proxy cho GET /wards/{wardCode}: tra một phường/xã bằng mã (không cần mã tỉnh)
import { NextResponse } from "next/server"
import { backendGet } from "@/lib/api/backend-get"

export async function GET(_req: Request, { params }: { params: Promise<{ wardCode: string }> }) {
  const { wardCode } = await params
  // Mã phường/xã là chuỗi số (ví dụ "20197"), chặn mọi ký tự khác trước khi ghép vào đường dẫn
  if (!/^\d{1,8}$/.test(wardCode)) return NextResponse.json({ message: "NOT_FOUND" }, { status: 404 })
  try {
    const data = await backendGet<unknown>(`/wards/${wardCode}`)
    return NextResponse.json(data)
  } catch (e) {
    const code = e instanceof Error ? e.message : "SERVER"
    return NextResponse.json({ message: code }, { status: code === "NOT_FOUND" ? 404 : 502 })
  }
}