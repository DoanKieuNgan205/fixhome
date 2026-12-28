import { proxy } from "@/lib/api/backend"

export async function PATCH() {
  return proxy("/notifications/read-all", "PATCH")
}