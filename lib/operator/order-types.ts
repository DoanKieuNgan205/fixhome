// lib/operator/order-types.ts

export type OrderStatus = "pending" | "running" | "done" | "cancelled";
export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Chờ phân công",
  running: "Đang thực hiện",
  done: "Hoàn thành",
  cancelled: "Đã hủy",
};

/**
 * 6 bước theo luồng thật của backend. Order.step: 0 = chưa có thợ, 1..6 = bước hiện tại, 6 = đã xong.
 * TECHNICIAN_SELECTED, TRAVELLING, ARRIVED, REPAIRING, PENDING_ACCEPTANCE, COMPLETED
 */
export const ORDER_STEPS = [
  "Khách chọn thợ",
  "KTV đang đến",
  "KTV đã đến",
  "Đang sửa chữa",
  "Chờ nghiệm thu",
  "Hoàn thành",
] as const;

export type PayState = "unpaid" | "paid";
export const PAY_LABEL: Record<PayState, string> = { unpaid: "Chưa thu", paid: "Đã thu" };

export interface Technician {
  id: string;
  name: string;
  initials: string;
  rating: number;
  jobsDone: number;
  phone: string;
  hub: string;
}

/* ---------- Dữ liệu từ API repair-orders ---------- */
export interface Paged<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
  totalPages: number;
}

export interface OrderMedia {
  url: string;
  type: string | null;
}

export interface Order {
  id: string;
  code: string; // order_code
  customer: string; // contact_name
  phone: string; // contact_phone
  /** API chỉ trả category_id; dùng tên nếu backend có, không thì "Danh mục #id". */
  service: string;
  address: string;
  wardCode: string | null;
  wardName?: string | null
  /** issue_description */
  note: string;
  customerNote: string | null;
  status: OrderStatus;
  /** status gốc từ backend */
  statusRaw: string;
  step: number;
  matchingStatus: string | null;
  matchingRound: number | null;
  matchingDeadlineAt: string | null;
  requestedTimeType: string | null;
  scheduledAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  travellingStartedAt: string | null;
  arrivedAt: string | null;
  repairStartedAt: string | null;
  completedAt: string | null;
  techId: string | null;
  techName: string | null;
  techPhone: string | null;
  price: number | null; // final_amount, null = đang cập nhật
  media: OrderMedia[];
  /** Phiên bản báo giá hiện tại và phiên bản đã được duyệt (từ API chi tiết đơn) */
  quoteRevision?: number | null;
  approvedQuoteRevision?: number | null;
}

/** Giờ hẹn: giờ cụ thể nếu có; đơn làm ngay (NOW) không có giờ hẹn. */
export const scheduleLabel = (o: Pick<Order, "scheduledAt" | "requestedTimeType">): string =>
  o.scheduledAt
    ? fmtDateTime(o.scheduledAt)
    : (o.requestedTimeType ?? "").toUpperCase() === "NOW"
      ? "Ngay khi có thợ"
      : "—";

/** Tên hiển thị của KTV: tên thật nếu có, không thì "KTV #id". */
export const techLabel = (o: Pick<Order, "techId" | "techName">): string | null =>
  o.techName ?? (o.techId ? `KTV #${o.techId}` : null);

/** Bộ lọc danh sách đơn. Ngày dạng yyyy-mm-dd (từ ô chọn ngày). */
export interface OrderFilter {
  keyword: string;
  status: string;
  matchingStatus: string;
  wardCode: string;
  scheduledFrom: string;
  scheduledTo: string;
  createdFrom: string;
  createdTo: string;
}
export const EMPTY_FILTER: OrderFilter = {
  keyword: "",
  status: "",
  matchingStatus: "",
  wardCode: "",
  scheduledFrom: "",
  scheduledTo: "",
  createdFrom: "",
  createdTo: "",
};

/** Một dòng trong lịch sử: gộp statusHistory và technicianHistory của API /history. */
export interface OrderHistoryItem {
  id: string;
  at: string | null;
  title: string;
  detail: string | null;
  actor: string | null;
}

export interface OrderNote {
  id: string;
  content: string;
  author: string;
  createdAt: string | null;
}

/** invited = đã mời nhưng thợ chưa phản hồi (respondedAt trống). */
export type QuoteStatus = "invited" | "pending" | "accepted" | "rejected" | "expired";
export const QUOTE_STATUS_LABEL: Record<QuoteStatus, string> = {
  invited: "Đã mời, chờ thợ báo giá",
  pending: "Chờ khách chọn",
  accepted: "Khách đã chọn",
  rejected: "Bị từ chối",
  expired: "Hết hạn",
};

export interface QuoteItem {
  id: string;
  type: string | null; // item_type
  name: string; // item_name
  quantity: number;
  minUnitPrice: number | null;
  maxUnitPrice: number | null;
}

export interface Quote {
  id: string;
  techId: string | null;
  /** API chỉ trả technicianId; hiện "KTV #id" cho tới khi có tên. */
  techName: string;
  status: QuoteStatus;
  statusRaw: string;
  invitationSource: string | null;
  inviteRound: number | null;
  distanceKm: number | null;
  matchingScore: number | null;
  minAmount: number | null; // estimatedMinAmount
  maxAmount: number | null; // estimatedMaxAmount
  discountAmount: number | null;
  warrantyDays: number | null;
  note: string | null;
  invitedAt: string | null;
  respondedAt: string | null;
  expiresAt: string | null;
  items: QuoteItem[];
}

export interface MatchingStatus {
  state: string | null;
  round: number | null;
  activeInvitations: number;
  quoteCount: number;
  expiresAt: string | null;
}

export interface TechnicianCandidate {
  id: string;
  name: string;
  phone: string;
  distanceKm: number | null;
  rating: number | null;
}

/* ---------- Đơn đã hủy (chưa có API, dùng dữ liệu mẫu) ---------- */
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

/* ---------- Định dạng hiển thị ---------- */
export const formatVnd = (n: number | null) =>
  n == null ? "Đang cập nhật" : `${n.toLocaleString("vi-VN")}đ`;

/** Khoảng giá: "300.000 – 500.000đ"; bằng nhau hoặc thiếu một đầu thì hiện một giá. */
export function fmtRange(min: number | null, max: number | null): string {
  if (min == null && max == null) return "Đang cập nhật";
  if (min == null || max == null || min === max) return formatVnd(min ?? max);
  return `${min.toLocaleString("vi-VN")} – ${max.toLocaleString("vi-VN")}đ`;
}

/** ISO -> "14:30 29/11/2026". Chuỗi không phải ngày hợp lệ được trả nguyên. */
export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}