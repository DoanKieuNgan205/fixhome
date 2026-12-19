// app/operator/dispatch/[id]/page.tsx
import Link from "next/link"
import { Suspense } from "react"
import { notFound } from "next/navigation"
import { AssignTechnician } from "@/components/operator/dispatch/assign-technician"
import { PageSkeleton } from "@/components/shared/skeletons"
import { getDispatchOrder } from "@/lib/api/operator-orders-read"

function Unavailable({ orderId }: { orderId: number }) {
  return (
    <div className="space-y-3 rounded-xl border border-amber-100 bg-amber-50 p-5 text-sm text-amber-800">
      <p className="font-semibold">Đơn này không còn trong danh sách chờ tìm thợ thủ công.</p>
      <p className="text-xs">
        Đơn có thể đã hết thời hạn tìm thợ (hệ thống chuyển sang &ldquo;Không tìm được thợ&rdquo;), hoặc đã có thợ nhận.
      </p>
      <div className="flex flex-wrap gap-4 text-xs font-semibold">
        <Link href="/operator/dispatch" className="text-cta hover:underline">Quay lại danh sách điều phối</Link>
        <Link href={`/operator/orders/${orderId}`} className="text-cta hover:underline">Xem chi tiết đơn hàng</Link>
      </div>
    </div>
  )
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const orderId = Number(id)
  if (!Number.isInteger(orderId) || orderId <= 0) notFound()

  let order: Awaited<ReturnType<typeof getDispatchOrder>>
  try {
    order = await getDispatchOrder(orderId)
  } catch (e) {
    const code = e instanceof Error ? e.message : "SERVER"
    if (code === "NOT_FOUND") notFound()
    if (code === "NOT_ASSIGNABLE") return <Unavailable orderId={orderId} />
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-sm text-red-600">
        Không tải được đơn hàng ({code}). Vui lòng thử lại.
      </div>
    )
  }
  return <AssignTechnician order={order} />
}

export default function DispatchAssignPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton variant="detail" label="Đang tải thông tin đơn hàng…" />}>
      <Content params={params} />
    </Suspense>
  )
}