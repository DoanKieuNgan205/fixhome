import { NextResponse, type NextRequest } from "next/server"
import { proxy } from "@/lib/api/backend"

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^\d+$/.test(id)) return NextResponse.json({ error: "VALIDATION" }, { status: 400 })
  return proxy(`/admin/technician-metrics/debt/${id}${req.nextUrl.search}`, "GET")
}