// lib/operator/order-actions.ts
// Các thao tác ghi. Ghi chú và lời mời thợ gọi API thật qua route nội bộ /api/operator/repair-orders.
// Xử lý hoàn tiền đơn đã hủy chưa có API nên vẫn là dữ liệu mẫu.
import { CANCELLED, getOrder } from "./order-read";
import type { CancelSource } from "./order-types";
import { CANCEL_SOURCE_LABEL } from "./order-types";

const BASE = "/api/operator/repair-orders";
const enc = encodeURIComponent;

async function post(url: string, body: unknown) {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("NETWORK");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "SERVER");
  return data;
}

/** POST /operator/repair-orders/{id}/notes (người tạo lấy từ JWT) */
export const addOrderNote = (id: string, content: string) =>
  post(`${BASE}/${enc(id)}/notes`, { content });

/** POST /operator/repair-orders/{orderId}/manual-invitations: gửi sau khi đã gọi điện trao đổi với thợ */
export const sendManualInvitation = (orderId: string, body: { technicianId: string; note?: string }) =>
  post(`${BASE}/${enc(orderId)}/manual-invitations`, { technician_id: body.technicianId, note: body.note });

const MESSAGES: Record<string, string> = {
  UNAUTHORIZED: "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.",
  FORBIDDEN: "Bạn không có quyền thực hiện thao tác này.",
  VALIDATION: "Dữ liệu không hợp lệ.",
  CONFLICT: "Đơn đã được xử lý hoặc không còn ở trạng thái phù hợp.",
  NOT_FOUND: "Không tìm thấy dữ liệu yêu cầu.",
  NETWORK: "Không kết nối được máy chủ.",
};

export function orderErrorMessage(e: unknown) {
  const code = e instanceof Error ? e.message : "";
  return MESSAGES[code] ?? "Không thực hiện được, vui lòng thử lại.";
}

/* ---------- Chưa có API: dữ liệu mẫu ---------- */
export function resolveRefund(code: string, decision: "approved" | "denied", reason: string): boolean {
  const c = CANCELLED.find((x) => x.code === code);
  if (!c || c.refund !== "pending") return false;
  c.refund = decision;
  c.resolution = reason.trim();
  return true;
}

/** Hủy đơn (tạm): chưa có API hủy, nên chỉ ghi vào danh sách đơn đã hủy dạng dữ liệu mẫu. */
export async function cancelOrder(id: string, source: CancelSource, reason: string): Promise<boolean> {
  const o = await getOrder(id).catch(() => null);
  if (!o || CANCELLED.some((c) => c.code === o.code)) return false;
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
    techName: o.techName,
    reason: reason.trim(),
    refund: "none",
  });
  return true;
}