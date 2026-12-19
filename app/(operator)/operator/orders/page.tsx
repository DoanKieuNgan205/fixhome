// app/(operator)/operator/orders/page.tsx
import { OrderList } from "@/components/operator/orders/order-list";

export const metadata = { title: "Tất cả đơn hàng · HomeFix" };

export default function OrdersPage() {
  return <OrderList />;
}