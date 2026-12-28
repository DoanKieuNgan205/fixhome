// app/(operator)/operator/orders/page.tsx
import { OrderList } from "@/components/operator/orders/order-list";

export const metadata = { title: "Tất cả đơn hàng · FixHome" };

export default function OrdersPage() {
  return <OrderList />;
}