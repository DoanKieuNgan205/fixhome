// lib/api/repair-order-actions-client.ts
// Client (chạy ở trình duyệt) cho hotline-order-controller:
//   POST /operator/repair-orders                      tạo đơn hộ khách
//   POST /operator/repair-orders/{id}/confirm-assignment   chọn thợ thay khách
//   POST /operator/repair-orders/{id}/decline-proposal     từ chối đề xuất thay khách
//   POST /operator/repair-orders/{id}/approve-quote-change duyệt đổi báo giá thay khách
//   POST /operator/repair-orders/{id}/confirm-completion   nghiệm thu thay khách
//   POST /operator/repair-orders/{id}/cancel               hủy đơn
// Đi qua route nội bộ /api/operator/repair-orders (giống các hàm đọc dữ liệu).
// Lưu ý: body tạo đơn dùng snake_case, còn body confirm/decline/approve dùng camelCase (đúng theo Swagger).

const BASE = "/api/operator/repair-orders";
const enc = (id: number | string) => encodeURIComponent(String(id));

/* =========================================================
   Lỗi
   ========================================================= */

export class ActionError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ActionError";
    this.status = status;
  }
}

/** Thông báo thân thiện; dùng khi bắt lỗi từ các hàm bên dưới. */
export function actionErrorMessage(e: unknown): string {
  if (e instanceof ActionError) {
    if (e.status === 401 || e.status === 403) return "Bạn không có quyền thực hiện thao tác này.";
    // Ưu tiên lời nhắn thật của backend để biết chính xác lý do
    if (e.message) return `${e.message} (mã lỗi ${e.status})`;
    if (e.status === 404) return "Không tìm thấy tài nguyên cần gọi (mã lỗi 404). Kiểm tra route proxy POST /api/operator/repair-orders hoặc dữ liệu gửi lên.";
    if (e.status === 405) return "Route proxy chưa hỗ trợ phương thức POST (mã lỗi 405).";
    if (e.status === 409) return "Dữ liệu đã thay đổi hoặc đơn không còn ở trạng thái phù hợp. Hãy tải lại trang (mã lỗi 409).";
    return `Có lỗi xảy ra, vui lòng thử lại (mã lỗi ${e.status}).`;
  }
  if (e instanceof Error && e.message === "NETWORK") return "Không kết nối được máy chủ. Kiểm tra mạng và thử lại.";
  return "Có lỗi xảy ra, vui lòng thử lại.";
}

/* =========================================================
   Gọi API
   ========================================================= */

type Raw = Record<string, unknown>;

async function post(path: string, body?: unknown, headers: Record<string, string> = {}): Promise<Raw | null> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      method: "POST",
      cache: "no-store",
      headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("NETWORK");
  }

  // 204 No Content hoặc body rỗng
  const text = await res.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const o = json && typeof json === "object" ? (json as Raw) : null;
    const pick = o && (o.message ?? o.error_description ?? o.detail ?? o.error ?? o.title);
    const msg = pick ? String(pick) : text && !o ? text.slice(0, 200) : "";
    throw new ActionError(msg, res.status);
  }
  return json && typeof json === "object" ? (json as Raw) : null;
}

const str = (v: unknown) => (v == null ? "" : String(v));
const strOrNull = (v: unknown) => (v == null || v === "" ? null : String(v));
const numOrNull = (v: unknown) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));

/* =========================================================
   1. Tạo đơn hộ khách
   ========================================================= */

export interface CreateOrderPayload {
  address: string;
  latitude: number; // -90..90
  longitude: number; // -180..180
  category_id: number;
  device_type_id: number;
  issue_description: string;
  requested_time_type: "NOW" | "SCHEDULED";
  scheduled_at?: string; // ISO 8601, bắt buộc khi SCHEDULED
  ward_code: string;
  contact_name: string;
  contact_phone: string;
  customer_note?: string;
  voucher_code?: string;
  media_ids?: number[];
}

export interface OrderSummary {
  id: number;
  orderCode: string;
  status: string;
  technicianId: number | null;
  finalAmount: number | null;
  updatedAt: string | null;
}

/**
 * Tạo mã chống gửi trùng. Tạo MỘT lần khi mở form và dùng lại cho mọi lần bấm "Tạo đơn" / thử lại,
 * để bấm đúp hoặc mạng chập chờn không tạo ra 2 đơn.
 */
export const newIdempotencyKey = (): string =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

function toSummary(r: Raw | null): OrderSummary {
  const o = r ?? {};
  return {
    id: Number(o.id ?? o.order_id),
    orderCode: str(o.order_code),
    status: str(o.status),
    technicianId: numOrNull(o.technician_id),
    finalAmount: numOrNull(o.final_amount),
    updatedAt: strOrNull(o.updated_at),
  };
}

/** POST /operator/repair-orders (201). Header Idempotency-Key là bắt buộc. */
export async function createOrder(payload: CreateOrderPayload, idempotencyKey: string): Promise<OrderSummary> {
  const body: CreateOrderPayload = {
    ...payload,
    scheduled_at: payload.requested_time_type === "SCHEDULED" ? payload.scheduled_at : undefined,
    ward_code: payload.ward_code.trim(),
    customer_note: payload.customer_note?.trim() || undefined,
    voucher_code: payload.voucher_code?.trim() || undefined,
    media_ids: payload.media_ids?.length ? payload.media_ids : undefined,
  };
  return toSummary(await post("", body, { "Idempotency-Key": idempotencyKey }));
}

/* =========================================================
   2. Chọn thợ thay khách
   ========================================================= */

export interface ProposalRef {
  proposalId: number; // id báo giá / đề xuất của thợ
  quoteVersion: string; // phiên bản báo giá (ISO timestamp), lấy từ dữ liệu báo giá
}

export interface AssignmentResult {
  orderId: number;
  orderCode: string;
  status: string;
  matchingStatus: string | null;
  selectedQuoteId: number | null;
  technicianId: number | null;
  quoteSelectedAt: string | null;
}

/** POST /{id}/confirm-assignment (200) */
export async function confirmAssignment(orderId: number | string, ref: ProposalRef): Promise<AssignmentResult> {
  const r = (await post(`/${enc(orderId)}/confirm-assignment`, ref)) ?? {};
  return {
    orderId: Number(r.order_id ?? orderId),
    orderCode: str(r.order_code),
    status: str(r.status),
    matchingStatus: strOrNull(r.matching_status),
    selectedQuoteId: numOrNull(r.selected_quote_id),
    technicianId: numOrNull(r.technician_id),
    quoteSelectedAt: strOrNull(r.quote_selected_at),
  };
}

/* =========================================================
   3. Từ chối đề xuất thay khách
   ========================================================= */

/** POST /{id}/decline-proposal (204) */
export async function declineProposal(orderId: number | string, ref: ProposalRef): Promise<void> {
  await post(`/${enc(orderId)}/decline-proposal`, ref);
}

/* =========================================================
   4. Duyệt thay đổi báo giá thay khách
   ========================================================= */

/** POST /{id}/approve-quote-change (204). quoteRevision là số phiên bản báo giá đang chờ duyệt. */
export async function approveQuoteChange(orderId: number | string, quoteRevision: number): Promise<void> {
  await post(`/${enc(orderId)}/approve-quote-change`, { quoteRevision });
}

/* =========================================================
   5. Xác nhận nghiệm thu thay khách
   ========================================================= */

/** POST /{id}/confirm-completion (200, không có body) */
export async function confirmCompletion(orderId: number | string): Promise<OrderSummary> {
  return toSummary(await post(`/${enc(orderId)}/confirm-completion`));
}

/* =========================================================
   6. Hủy đơn
   ========================================================= */

/** POST /{id}/cancel (200). `reason` không bắt buộc theo Swagger nhưng nên luôn nhập để lưu vết. */
export async function cancelOrder(orderId: number | string, reason?: string): Promise<OrderSummary> {
  return toSummary(await post(`/${enc(orderId)}/cancel`, { reason: reason?.trim() || undefined }));
}

/* =========================================================
   Điều kiện hiện nút (theo mã trạng thái gốc order.statusRaw)
   TODO: đối chiếu với backend, các điều kiện dưới đây suy ra từ luồng trạng thái.
   ========================================================= */

const up = (s?: string | null) => (s ?? "").toUpperCase();

/** Chọn thợ thay khách: đơn đang chờ báo giá */
export const canConfirmAssignment = (raw?: string | null) => up(raw) === "WAITING_QUOTES";

/** Nghiệm thu thay khách: đơn đang ở bước "Chờ nghiệm thu" */
export const canConfirmCompletion = (raw?: string | null) => up(raw) === "PENDING_ACCEPTANCE";

/** Hủy đơn: chưa hoàn thành và chưa bị hủy */
export const canCancelOrder = (raw?: string | null) => !["COMPLETED", "CANCELLED", ""].includes(up(raw));