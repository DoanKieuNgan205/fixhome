import type { NextRequest } from "next/server"
import { proxy } from "@/lib/api/backend"

export async function GET(req: NextRequest) {
  return proxy(`/admin/technician-metrics/orders${req.nextUrl.search}`, "GET")
}