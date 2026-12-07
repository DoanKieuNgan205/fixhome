// lib/operator/order-types.ts

export const AREAS = ["Cầu Giấy", "Thanh Xuân", "Đống Đa", "Hà Đông"] as const;
export type Area = (typeof AREAS)[number];

export type OrderStatus = "pending" | "running" | "done";
export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Chờ phân công",
  running: "Đang thực hiện",
  done: "Hoàn thành",
};

/** 6 bước của một đơn. Order.step: 0 = chưa phân công, 1..6 = bước hiện tại, 6 = đã xong. */
export const ORDER_STEPS = [
  "Đã phân công",
  "KTV đang đến",
  "KTV báo giá",
  "Khách đồng ý giá",
  "Đang thực hiện",
  "Hoàn thành",
] as const;

export type PayState = "unpaid" | "paid";
export const PAY_LABEL: Record<PayState, string> = { unpaid: "Chưa thu", paid: "Đã thu" };

export type OrderDay = "today" | "yesterday";
export const DAY_LABEL: Record<OrderDay, string> = { today: "Hôm nay", yesterday: "Hôm qua" };

export interface Technician {
  id: string; // KTV-0842
  name: string;
  initials: string;
  rating: number;
  jobsDone: number;
  phone: string;
  hub: string;
}

export interface Order {
  code: string; // HF-8910
  customer: string;
  phone: string;
  service: string;
  address: string;
  area: Area;
  note: string;
  techId: string | null;
  slot: string; // "14:30"
  day: OrderDay;
  status: OrderStatus;
  step: number;
  price: number | null; // null = đang cập nhật
  pay: PayState;
}

/* ---------- Đơn đã hủy ---------- */
export type CancelSource = "customer" | "ktv" | "system";
export const CANCEL_SOURCE_LABEL: Record<CancelSource, string> = {
  customer: "Khách yêu cầu",
  ktv: "KTV báo hủy",
  system: "Hệ thống tự hủy",
};

export type RefundState = "none" | "pending" | "approved" | "denied";

export interface TechReport {
  reason: string;
  note?: string;
  rating: number;
  checkedIn: boolean; // GPS trùng khớp
  checkInAt: string;
}

export interface CancelledOrder {
  code: string;
  customer: string;
  phone: string;
  service: string;
  category: string;
  address: string;
  source: CancelSource;
  cancelledAt: string; // "10:30 24/10"
  techName: string | null;
  reason: string;
  refund: RefundState;
  report?: TechReport;
  resolution?: string; // lý do điều phối viên xử lý hoàn tiền
}

export const formatVnd = (n: number | null) =>
  n == null ? "Đang cập nhật" : `${n.toLocaleString("vi-VN")}đ`;