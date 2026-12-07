// app/(operator)/operator/orders/[code]/page.tsx
import { Suspense } from "react";
import { OrderDetail } from "@/components/operator/orders/order-detail";

type Params = Promise<{ code: string }>;

async function Detail({ params }: { params: Params }) {
  const { code } = await params;
  return <OrderDetail code={decodeURIComponent(code)} />;
}

export default function OrderDetailPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-slate-500">Đang tải đơn hàng…</p>}>
      <Detail params={params} />
    </Suspense>
  );
}