// lib/operator/order-actions.ts
// Các thao tác ghi. Hiện sửa trực tiếp kho mock; khi có API, thay bằng POST/PATCH.
import { CANCELLED, ORDERS, getOrder, getTech } from "./order-read";
import type { Area, CancelSource, Order } from "./order-types";
import { CANCEL_SOURCE_LABEL } from "./order-types";

export interface NewOrderInput {
  customer: string;
  phone: string; // 10 chữ số
  service: string;
  address: string;
  area: Area;
  slot: string;
  note: string;
}

export const PHONE_RE = /^0\d{9}$/;

const nextCode = () => `HF-${Math.max(...ORDERS.map((o) => Number(o.code.slice(3)))) + 1}`;
const prettyPhone = (p: string) => p.replace(/(\d{4})(\d{3})(\d{3})/, "$1.$2.$3");

export function createOrder(input: NewOrderInput): Order {
  const order: Order = {
    code: nextCode(),
    customer: input.customer.trim(),
    phone: prettyPhone(input.phone),
    service: input.service,
    address: `${input.address.trim()}, ${input.area}, Hà Nội`,
    area: input.area,
    note: input.note.trim() || "Khách chưa mô tả thêm.",
    techId: null,
    slot: input.slot,
    day: "today",
    status: "pending",
    step: 0,
    price: null,
    pay: "unpaid",
  };
  ORDERS.unshift(order);
  return order;
}

/** Chuyển đơn sang bước tiếp theo. Bước 6 đóng đơn và chốt giá nếu chưa có. */
export function advanceOrder(code: string): Order | null {
  const o = getOrder(code);
  if (!o || o.status === "done" || o.step >= 6) return o;
  o.step = Math.max(o.step, 0) + 1;
  if (o.status === "pending") o.status = "running";
  if (o.step === 6) {
    o.status = "done";
    o.price ??= 480_000;
  }
  return o;
}

/** Hủy đơn: gỡ khỏi danh sách đơn và đưa vào danh sách đơn đã hủy. */
export function cancelOrder(code: string, source: CancelSource, reason: string): boolean {
  const i = ORDERS.findIndex((o) => o.code === code);
  if (i < 0) return false;
  const [o] = ORDERS.splice(i, 1);
  const now = new Date();
  const hhmm = now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  const ddmm = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}`;
  CANCELLED.unshift({
    code: o.code,
    customer: o.customer,
    phone: o.phone,
    service: o.service,
    category: CANCEL_SOURCE_LABEL[source],
    address: o.address,
    source,
    cancelledAt: `${hhmm} ${ddmm}`,
    techName: getTech(o.techId)?.name ?? null,
    reason: reason.trim(),
    refund: "none",
  });
  return true;
}

export function resolveRefund(code: string, decision: "approved" | "denied", reason: string): boolean {
  const c = CANCELLED.find((x) => x.code === code);
  if (!c || c.refund !== "pending") return false;
  c.refund = decision;
  c.resolution = reason.trim();
  return true;
}