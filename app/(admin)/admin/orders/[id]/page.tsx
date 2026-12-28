// app/(admin)/admin/orders/[id]/page.tsx
import { Suspense } from "react"
import { OrderDetail } from "@/components/operator/orders/order-detail"
import { PageSkeleton } from "@/components/shared/skeletons"

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <OrderDetail id={id} readOnly basePath="/admin/orders" />
}

export default function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton variant="detail" label="Đang tải chi tiết đơn hàng…" />}>
      <Content params={params} />
    </Suspense>
  )
}