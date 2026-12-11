// app/(operator)/operator/orders/manual-assignment/page.tsx
import { ManualAssignmentList } from "@/components/operator/orders/manual-assignment-list";

export const metadata = { title: "Đơn chờ tìm thợ thủ công · HomeFix" };

export default function ManualAssignmentPage() {
  return <ManualAssignmentList />;
}