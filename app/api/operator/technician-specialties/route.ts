import { proxy } from "@/lib/api/backend"

export async function GET() {
  return proxy("/operator/technician-specialties", "GET")
}