import { proxy } from "@/lib/api/backend"

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return proxy(`/operator/warranty-requests/hotline/${encodeURIComponent(id)}/confirm-schedule`, "POST", await req.json())
}