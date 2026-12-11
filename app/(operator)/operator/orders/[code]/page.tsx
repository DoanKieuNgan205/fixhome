// app/(operator)/operator/orders/[code]/page.tsx
import { Suspense } from "react";
import { OrderDetail } from "@/components/operator/orders/order-detail";

type Params = Promise<{ code: string }>;

async function Detail({ params }: { params: Params }) {
  const { code } = await params;
  // Giá trị trên URL chính là {id} dùng cho API GET /operator/repair-orders/{id}
  return <OrderDetail id={decodeURIComponent(code)} />;
}

export default function OrderDetailPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-slate-500">Đang tải đơn hàng…</p>}>
      <Detail params={params} />
    </Suspense>
  );
}