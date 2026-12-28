import type { NextRequest } from "next/server"
import { proxy } from "@/lib/api/backend"

export async function PATCH(
  _req: NextRequest,
  context: { params: Promise<{ notificationId: string }> },
) {
  const { notificationId } = await context.params
  return proxy(`/notifications/${encodeURIComponent(notificationId)}/read`, "PATCH")
}