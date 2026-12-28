// app/(operator)/operator/orders/cancelled/page.tsx
import { CancelledList } from "@/components/operator/cancelled-orders/cancelled-list";

export const metadata = { title: "Đơn đã hủy · FixHome" };

export default function CancelledOrdersPage() {
  return <CancelledList />;
}