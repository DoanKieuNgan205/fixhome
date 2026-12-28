import type { NextRequest } from "next/server"
import { proxy } from "@/lib/api/backend"

export async function GET(req: NextRequest) {
  return proxy(`/notifications${req.nextUrl.search}`, "GET")
}