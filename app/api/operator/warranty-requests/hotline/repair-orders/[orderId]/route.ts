import { proxy } from "@/lib/api/backend"

export async function POST(req: Request, { params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params
  return proxy(`/operator/warranty-requests/hotline/repair-orders/${encodeURIComponent(orderId)}`, "POST", await req.json())
}