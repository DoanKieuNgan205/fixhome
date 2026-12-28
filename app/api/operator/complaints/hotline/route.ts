import { proxy } from "@/lib/api/backend"

export async function POST(req: Request) {
  return proxy("/operator/complaints/hotline", "POST", await req.json())
}