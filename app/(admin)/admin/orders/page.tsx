// app/(admin)/admin/orders/page.tsx
import { Suspense } from "react"
import { AdminOrderList } from "@/components/admin/orders/admin-order-list"
import { PageSkeleton } from "@/components/shared/skeletons"

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<PageSkeleton stats={4} columns={9} label="Đang tải danh sách đơn hàng…" />}>
      <AdminOrderList />
    </Suspense>
  )
}