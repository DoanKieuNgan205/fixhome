// lib/operator/order-read.ts
// Lớp đọc dữ liệu đơn hàng. Gọi route nội bộ /api/operator/repair-orders (route đó dùng
// API_BASE_URL và token ở phía server, giống các chức năng khác). Đơn đã hủy chưa có API
// nên vẫn dùng dữ liệu mẫu ở cuối file.
import type {
  CancelSource,
  CancelledOrder,
  MatchingStatus,
  Order,
  OrderHistoryItem,
  OrderMedia,
  OrderFilter,
  OrderNote,
  OrderStatus,
  Paged,
  Quote,
  QuoteItem,
  QuoteStatus,
  TechnicianCandidate,
} from "./order-types";

/* ============================================================
   Gọi API
   ============================================================ */
const BASE = "/api/operator/repair-orders";
const enc = encodeURIComponent;

async function get(path: string, query?: Record<string, string | number | undefined>, signal?: AbortSignal): Promise<unknown> {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== "") sp.set(k, String(v));
  }
  const qs = sp.toString();
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}${qs ? `?${qs}` : ""}`, { signal });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new Error("NETWORK");
  }
  const data = (await res.json().catch(() => null)) as unknown;
  if (!res.ok) throw new Error((data as { error?: string } | null)?.error ?? "SERVER");
  return data;
}

/* Backend chỉ trả category_id, không trả tên: tra tên danh mục qua /api/catalog/categories (lấy một lần rồi nhớ lại). */
let categoryNames: Promise<Map<string, string>> | null = null;

function loadCategoryNames(): Promise<Map<string, string>> {
  if (!categoryNames) {
    categoryNames = fetch("/api/catalog/categories")
      .then((r) => (r.ok ? r.json() : []))
      .then((raw: unknown) => {
        const m = new Map<string, string>();
        if (Array.isArray(raw)) {
          for (const c of raw as Dto[]) {
            if (c && c.id != null && c.name) m.set(String(c.id), String(c.name));
          }
        }
        return m;
      })
      .catch(() => {
        categoryNames = null; // lần sau thử lại
        return new Map<string, string>();
      });
  }
  return categoryNames;
}

/* Tên phường/xã: tra bằng GET /wards/{wardCode} (qua /api/catalog/wards/{code}), nhớ theo từng mã. */
const wardNames = new Map<string, Promise<string | null>>();

function loadWardName(code: string): Promise<string | null> {
  let p = wardNames.get(code);
  if (!p) {
    p = fetch(`/api/catalog/wards/${encodeURIComponent(code)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((w: unknown) => {
        const d = w && typeof w === "object" ? (w as Dto) : null;
        const name = d ? (d.full_name ?? d.fullName ?? d.name) : null;
        return name ? String(name) : null;
      })
      .catch(() => null);
    wardNames.set(code, p);
  }
  return p;
}

/** Order kèm tên phường/xã. Thêm `wardName?: string | null` vào interface Order ở order-types.ts để giao diện dùng được. */
type OrderNamed = Order & { wardName?: string | null };

/** Bổ sung các tên mà backend chỉ trả dạng mã: tên danh mục và tên phường/xã. */
async function withNames(o: Order): Promise<OrderNamed> {
  const m = /^Danh mục #(\d+)$/.exec(o.service);
  const [catName, wardName] = await Promise.all([
    m ? loadCategoryNames().then((c) => c.get(m[1])) : Promise.resolve(undefined),
    o.wardCode ? loadWardName(o.wardCode) : Promise.resolve(null),
  ]);
  return { ...o, service: catName ?? o.service, wardName };
}

const dayStart = (d: string) => (d ? new Date(`${d}T00:00:00`).toISOString() : undefined);
const dayEnd = (d: string) => (d ? new Date(`${d}T23:59:59.999`).toISOString() : undefined);

/** GET /operator/repair-orders (page bắt đầu từ 1, page_size mặc định 20) */
export async function listOrders(
  p: { page: number; size: number; filter: OrderFilter },
  signal?: AbortSignal,
): Promise<Paged<Order>> {
  const f = p.filter;
  const raw = await get(
    "",
    {
      page: p.page,
      page_size: p.size,
      keyword: f.keyword,
      status: f.status,
      matching_status: f.matchingStatus,
      ward_code: f.wardCode,
      scheduled_from: dayStart(f.scheduledFrom),
      scheduled_to: dayEnd(f.scheduledTo),
      created_from: dayStart(f.createdFrom),
      created_to: dayEnd(f.createdTo),
    },
    signal,
  );
  const paged = toPaged(raw, toOrder, p.page);
  return { ...paged, items: await Promise.all(paged.items.map(withNames)) };
}

/** GET /operator/repair-orders/{id} */
export async function getOrder(id: string, signal?: AbortSignal): Promise<Order> {
  return withNames(toOrder(unwrap(await get(`/${enc(id)}`, undefined, signal))));
}

/** GET /operator/repair-orders/{id}/history: { statusHistory[], technicianHistory[] } gộp thành một dòng thời gian, mới nhất trước */
export async function listOrderHistory(id: string, signal?: AbortSignal): Promise<OrderHistoryItem[]> {
  return toHistory(unwrap(await get(`/${enc(id)}/history`, undefined, signal)));
}

/** GET /operator/repair-orders/{id}/notes (mới nhất trước; page từ 1, page_size mặc định 20) */
export async function listOrderNotes(
  id: string,
  p: { page: number; size: number },
  signal?: AbortSignal,
): Promise<Paged<OrderNote>> {
  const raw = await get(`/${enc(id)}/notes`, { page: p.page, page_size: p.size }, signal);
  return toPaged(raw, toNote, p.page);
}

/** GET /operator/repair-orders/{id}/quotes (gồm cả bị từ chối, hết hạn; page từ 1, page_size mặc định 20; lọc thêm được bằng ?status=) */
export async function listOrderQuotes(
  id: string,
  p: { page: number; size: number },
  signal?: AbortSignal,
): Promise<Paged<Quote>> {
  const raw = await get(`/${enc(id)}/quotes`, { page: p.page, page_size: p.size }, signal);
  return toPaged(raw, toQuote, p.page);
}

/** GET /operator/repair-orders/{id}/quotes/{quoteId} */
export async function getOrderQuote(id: string, quoteId: string, signal?: AbortSignal): Promise<Quote> {
  return toQuote(unwrap(await get(`/${enc(id)}/quotes/${enc(quoteId)}`, undefined, signal)), 0);
}

/** GET /operator/repair-orders/{id}/matching-status */
export async function getMatchingStatus(id: string, signal?: AbortSignal): Promise<MatchingStatus> {
  return toMatchingStatus(unwrap(await get(`/${enc(id)}/matching-status`, undefined, signal)));
}

/** GET /operator/repair-orders/manual-assignment: đơn hết hạn chờ tìm thợ thủ công (page từ 1). Mỗi dòng cùng dạng với danh sách đơn. */
export async function listManualAssignment(
  p: { page: number; size: number },
  signal?: AbortSignal,
): Promise<Paged<Order>> {
  const raw = await get("/manual-assignment", { page: p.page, page_size: p.size }, signal);
  const paged = toPaged(raw, toOrder, p.page);
  return { ...paged, items: await Promise.all(paged.items.map(withNames)) };
}

/** GET /operator/repair-orders/{orderId}/manual-technicians: tìm theo tên, SĐT, bán kính quanh khách */
export async function searchManualTechnicians(
  orderId: string,
  p: { keyword?: string; radiusKm?: number },
  signal?: AbortSignal,
): Promise<TechnicianCandidate[]> {
  const raw = await get(`/${enc(orderId)}/manual-technicians`, { keyword: p.keyword, radius_km: p.radiusKm }, signal);
  return toList(raw, toCandidate);
}

/* ============================================================
   Đổi dữ liệu backend (snake_case) sang kiểu giao diện dùng.
   Nơi DUY NHẤT biết tên field của backend: mỗi field thử lần lượt vài tên phổ biến,
   mỗi tên camelCase tự được thử thêm dạng snake_case. Sửa danh sách tên ở đây khi
   đã có response thật.
   ============================================================ */
type Dto = Record<string, unknown>;

const snake = (k: string) => k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

function field(o: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, k) => {
    if (!acc || typeof acc !== "object") return undefined;
    const d = acc as Dto;
    return d[k] ?? d[snake(k)];
  }, o);
}

function pick(o: unknown, ...paths: string[]): unknown {
  for (const p of paths) {
    const v = field(o, p);
    if (v !== undefined && v !== null && v !== "") return v;
  }
  return undefined;
}

const str = (o: unknown, ...p: string[]): string | null => {
  const v = pick(o, ...p);
  return v === undefined ? null : String(v);
};

const num = (o: unknown, ...p: string[]): number | null => {
  const v = pick(o, ...p);
  if (v === undefined) return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isNaN(n) ? null : n;
};

const arr = (o: unknown, ...p: string[]): Dto[] => {
  const v = pick(o, ...p);
  return Array.isArray(v) ? (v as Dto[]) : [];
};

/** Bóc lớp bao `{ data: {...} }` nếu có. */
function unwrap(raw: unknown): unknown {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const d = (raw as Dto).data;
    if (d && typeof d === "object" && !Array.isArray(d)) return d;
  }
  return raw;
}

function mapStatus(raw: string): OrderStatus {
  const s = raw.toUpperCase();
  if (/CANCEL|REJECT|EXPIRED|FAILED/.test(s)) return "cancelled";
  if (/COMPLET|DONE|FINISH|PAID|CLOSED/.test(s)) return "done";
  // Đã có thợ và đang thực hiện. Đặt trước nhóm "chờ" vì PENDING_ACCEPTANCE là chờ khách nghiệm thu, không phải chờ phân công.
  if (/PENDING_ACCEPTANCE|TECHNICIAN_SELECTED|TRAVELLING|ARRIVED|REPAIRING/.test(s)) return "running";
  // NO_TECHNICIAN_FOUND: hết vòng tìm thợ tự động, cần điều phối tìm thủ công
  if (/NO_TECHNICIAN|EXHAUSTED|PENDING|MATCHING|WAITING|NEW|OPEN|UNASSIGNED|SEARCH|MANUAL/.test(s)) return "pending";
  return "running";
}

// Thứ tự quan trọng: khớp dòng đầu tiên. Khớp với ORDER_STEPS trong order-types.ts.
const STEP_RULES: [RegExp, number][] = [
  [/COMPLET|DONE|FINISH|CLOSED/, 6],
  [/PENDING_ACCEPTANCE/, 5],
  [/REPAIRING|IN_PROGRESS|WORKING|PROCESSING/, 4],
  [/ARRIV/, 3],
  [/TRAVEL|ON_THE_WAY|EN_ROUTE|COMING/, 2],
  [/TECHNICIAN_SELECTED|ASSIGN|QUOT|ACCEPT|APPROV|CONFIRM/, 1],
];

function mapStep(raw: string, status: OrderStatus, o: unknown): number {
  if (status === "pending" || status === "cancelled") return 0;
  if (status === "done") return 6;
  // Mốc thời gian thật từ backend, rồi mới đến tên trạng thái
  const byTime = pick(o, "completedAt")
    ? 6
    : pick(o, "repairStartedAt")
      ? 4
      : pick(o, "arrivedAt")
        ? 3
        : pick(o, "travellingStartedAt")
          ? 2
          : 0;
  const byName = STEP_RULES.find(([re]) => re.test(raw.toUpperCase()))?.[1] ?? 1;
  return Math.max(byTime, byName);
}

function mapQuoteStatus(raw: string, respondedAt: string | null): QuoteStatus {
  const t = raw.toUpperCase();
  if (/ACCEPT|SELECT|CHOSEN|APPROV|WON/.test(t)) return "accepted";
  if (/REJECT|DECLIN/.test(t)) return "rejected";
  if (/EXPIR|TIMEOUT|CANCEL/.test(t)) return "expired";
  return respondedAt ? "pending" : "invited";
}

function toMedia(m: Dto): OrderMedia | null {
  const url = str(m, "url", "mediaUrl", "fileUrl", "link");
  return url ? { url, type: str(m, "type", "mediaType", "contentType") } : null;
}

/**
 * Danh sách trả phẳng (camelCase). Chi tiết trả { order: {snake_case...}, matchingStatus, ... }.
 * Hàm này nhận cả hai dạng.
 */
function toOrder(raw: unknown): Order {
  const root = unwrap(raw);
  const nested = field(root, "order");
  const o: unknown = nested && typeof nested === "object" ? nested : root;

  const id = str(o, "id", "orderId") ?? "";
  const statusRaw = str(o, "status", "orderStatus") ?? "";
  const status = mapStatus(statusRaw);
  const categoryId = str(o, "categoryId");

  return {
    id,
    code: str(o, "orderCode", "code") ?? id,
    customer: str(o, "contactName", "customerName") ?? str(root, "customer.fullName", "customer.name") ?? "—",
    phone: str(o, "contactPhone", "customerPhone") ?? str(root, "customer.phone") ?? "—",
    service:
      str(o, "categoryName", "serviceName") ??
      str(root, "category.name", "service.name") ??
      (categoryId ? `Danh mục #${categoryId}` : "—"),
    address: str(o, "address") ?? "—",
    wardCode: str(o, "wardCode"),
    note: str(o, "issueDescription", "description") ?? "",
    customerNote: str(o, "customerNote"),
    status,
    statusRaw,
    step: mapStep(statusRaw, status, o),
    matchingStatus: str(root, "matchingStatus") ?? str(o, "matchingStatus"),
    matchingRound: num(root, "matchingRound") ?? num(o, "matchingRound"),
    matchingDeadlineAt: str(root, "matchingDeadlineAt") ?? str(o, "matchingDeadlineAt"),
    requestedTimeType: str(o, "requestedTimeType"),
    scheduledAt: str(o, "scheduledAt"),
    createdAt: str(o, "createdAt"),
    updatedAt: str(o, "updatedAt"),
    travellingStartedAt: str(o, "travellingStartedAt"),
    arrivedAt: str(o, "arrivedAt"),
    repairStartedAt: str(o, "repairStartedAt"),
    completedAt: str(o, "completedAt"),
    techId: str(o, "technicianId") ?? str(root, "technician.id", "assignment.technicianId"),
    techName:
      str(root, "technician.fullName", "technician.name", "assignment.technicianName", "assignedTechnician.fullName") ??
      str(o, "technicianName"),
    techPhone:
      str(root, "technician.phone", "assignment.technicianPhone", "assignedTechnician.phone") ?? str(o, "technicianPhone"),
    price: num(o, "finalAmount", "totalAmount"),
    quoteRevision: num(root, "quoteRevision") ?? num(o, "quoteRevision"),
    approvedQuoteRevision: num(root, "approvedQuoteRevision") ?? num(o, "approvedQuoteRevision"),
    media: [...arr(root, "media", "images", "attachments"), ...arr(o, "media", "images", "attachments")]
      .map(toMedia)
      .filter((m): m is OrderMedia => m !== null),
  };
}

// Tài khoản #0 là hệ thống tự động (tìm thợ, hết hạn...)
const accountLabel = (id: string | null) => (id === null ? null : id === "0" ? "Hệ thống" : `Tài khoản #${id}`);

function toHistory(raw: unknown): OrderHistoryItem[] {
  const events: OrderHistoryItem[] = [];

  arr(raw, "statusHistory").forEach((d, i) => {
    const by = str(d, "changedByAccountId");
    events.push({
      id: `s-${str(d, "id") ?? i}`,
      at: str(d, "createdAt"),
      title: `Chuyển trạng thái: ${str(d, "status") ?? "—"}`,
      detail: str(d, "reason"),
      actor: accountLabel(by),
    });
  });

  arr(raw, "technicianHistory").forEach((d, i) => {
    const key = str(d, "id") ?? String(i);
    const tech = str(d, "technicianId") ?? "?";
    const by = str(d, "assignedByAccountId");
    const source = str(d, "assignmentSource");
    events.push({
      id: `a-${key}`,
      at: str(d, "assignedAt"),
      title: `Phân công KTV #${tech}`,
      detail: source ? `Nguồn phân công: ${source}` : null,
      actor: accountLabel(by),
    });
    const un = str(d, "unassignedAt");
    if (un) {
      events.push({
        id: `u-${key}`,
        at: un,
        title: `Gỡ phân công KTV #${tech}`,
        detail: str(d, "unassignmentReason"),
        actor: null,
      });
    }
  });

  const t = (x: string | null) => (x ? Date.parse(x) || 0 : 0);
  return events.sort((a, b) => t(b.at) - t(a.at));
}

function toNote(raw: unknown, i: number): OrderNote {
  const d = raw as Dto;
  const authorId = str(d, "createdByAccountId", "createdBy");
  return {
    id: str(d, "id") ?? String(i),
    content: str(d, "content", "note", "text") ?? "",
    // API chỉ trả createdByAccountId, chưa có tên người viết
    author: str(d, "authorName", "createdByName", "author.fullName") ?? (authorId ? `Nhân viên #${authorId}` : "Nhân viên vận hành"),
    createdAt: str(d, "createdAt"),
  };
}

function toQuoteItem(raw: unknown, i: number): QuoteItem {
  const d = raw as Dto;
  return {
    id: str(d, "id") ?? String(i),
    type: str(d, "itemType"),
    name: str(d, "itemName", "name") ?? "Hạng mục",
    quantity: num(d, "quantity", "qty") ?? 1,
    minUnitPrice: num(d, "minUnitPrice", "unitPrice"),
    maxUnitPrice: num(d, "maxUnitPrice", "unitPrice"),
  };
}

function toQuote(raw: unknown, i: number): Quote {
  const d = raw as Dto;
  const techId = str(d, "technicianId");
  const statusRaw = str(d, "status") ?? "";
  const respondedAt = str(d, "respondedAt");
  return {
    id: str(d, "id", "quoteId") ?? String(i),
    techId,
    techName: str(d, "technicianName", "technician.fullName", "technician.name") ?? (techId ? `KTV #${techId}` : "Kỹ thuật viên"),
    status: mapQuoteStatus(statusRaw, respondedAt),
    statusRaw,
    invitationSource: str(d, "invitationSource"),
    inviteRound: num(d, "inviteRound"),
    distanceKm: num(d, "distanceKm"),
    matchingScore: num(d, "matchingScore"),
    minAmount: num(d, "estimatedMinAmount"),
    maxAmount: num(d, "estimatedMaxAmount"),
    discountAmount: num(d, "discountAmount"),
    warrantyDays: num(d, "warrantyDurationDays"),
    note: str(d, "note"),
    invitedAt: str(d, "invitedAt"),
    respondedAt,
    expiresAt: str(d, "expiresAt"),
    items: arr(d, "items").map(toQuoteItem),
  };
}

function toMatchingStatus(raw: unknown): MatchingStatus {
  return {
    state: str(raw, "matchingStatus", "status", "state"),
    round: num(raw, "matchingRound", "round", "currentRound"),
    activeInvitations: num(raw, "invitedCount", "activeInvitations", "pendingInvitations", "validInvitations", "openInvitations") ?? 0,
    quoteCount: num(raw, "submittedQuoteCount", "quoteCount", "quotesCount", "totalQuotes") ?? 0,
    expiresAt: str(raw, "matchingExpiresAt", "matchingDeadlineAt", "expiresAt", "roundExpiresAt", "deadline"),
  };
}

function toCandidate(raw: unknown, i: number): TechnicianCandidate {
  const d = raw as Dto;
  return {
    id: str(d, "id", "technicianId") ?? String(i),
    name: str(d, "fullName", "name", "technicianName") ?? "Kỹ thuật viên",
    phone: str(d, "phone", "phoneNumber") ?? "—",
    distanceKm: num(d, "distanceKm", "distance"),
    rating: num(d, "rating", "averageRating"),
  };
}

function rows(raw: unknown): unknown[] {
  const root = unwrap(raw);
  if (Array.isArray(root)) return root;
  const v = pick(root, "items", "content", "records", "results", "data", "history");
  return Array.isArray(v) ? v : [];
}

function toList<T>(raw: unknown, map: (d: unknown, i: number) => T): T[] {
  return rows(raw).map(map);
}

function toPaged<T>(raw: unknown, map: (d: unknown, i: number) => T, requestedPage: number): Paged<T> {
  const root = unwrap(raw);
  const items = rows(raw).map(map);
  const size = num(root, "size", "pageSize", "limit", "pagination.size") ?? (items.length || 1);
  const total = num(root, "total", "totalItems", "totalElements", "totalCount", "pagination.total") ?? items.length;
  return {
    items,
    page: requestedPage, // backend nhận page từ 1; không tin số trang trả về
    size,
    total,
    totalPages: num(root, "totalPages", "pagination.totalPages") ?? Math.max(1, Math.ceil(total / size)),
  };
}

/* ============================================================
   Đơn đã hủy: chưa có API, dùng dữ liệu mẫu
   ============================================================ */
export const CANCELLED: CancelledOrder[] = [
  {
    code: "HF-8921", customer: "Nguyễn Mai Phương", phone: "0912.882.xxx",
    service: "Sửa chữa điều hòa Daikin Inverter", category: "Đơn sửa điện lạnh",
    address: "Tầng 8 Căn 804, Discovery Complex, Q. Cầu Giấy, Hà Nội",
    source: "customer", cancelledAt: "10:30 24/10", techName: "Trần Đình Quyết",
    reason: "Khách bận việc gia đình đột xuất, đã tự gọi thợ quản lý chung cư sửa gấp.",
    refund: "pending",
    report: {
      reason: "Khách không đồng ý giá sau khi kiểm tra",
      note: "Đã tháo vỏ dàn lạnh kiểm tra hỏng tụ quạt, báo giá 480k khách thấy đắt nên không đồng ý sửa, yêu cầu thợ rập lại.",
      rating: 4.9, checkedIn: true, checkInAt: "14:05",
    },
  },
  {
    code: "HF-8930", customer: "Trần Thị Bích", phone: "0988.318.xxx",
    service: "Bảo dưỡng máy giặt Electrolux", category: "Đơn vệ sinh bảo trì",
    address: "Số 12 ngõ 45, Thanh Xuân, Hà Nội",
    source: "ktv", cancelledAt: "11:15 24/10", techName: "Lê Văn Hùng",
    reason: "KTV gặp sự cố hỏng xe đột xuất trên đường di chuyển, không kịp ca sau.", refund: "none",
  },
  {
    code: "HF-8942", customer: "Phạm Quốc Hưng", phone: "0903.104.xxx",
    service: "Thông tắc bồn cầu và đường ống", category: "Đơn khẩn cấp điện nước",
    address: "Số 8 Trần Duy Hưng, Cầu Giấy, Hà Nội",
    source: "system", cancelledAt: "12:00 24/10", techName: null,
    reason: "Quá thời hạn 30 phút phát đơn tự động không có KTV nhận trong khu vực.", refund: "none",
  },
  {
    code: "HF-8945", customer: "Lê Hoài Nam", phone: "0977.218.xxx",
    service: "Sửa bình nóng lạnh Ariston 30L", category: "Đơn sửa gia dụng",
    address: "Số 5 Khuất Duy Tiến, Thanh Xuân, Hà Nội",
    source: "customer", cancelledAt: "14:20 24/10", techName: "Hoàng Trọng Kim",
    reason: "Khách báo thiết bị tự hoạt động lại bình thường sau khi gạt aptomat nguồn.", refund: "none",
  },
  {
    code: "HF-8948", customer: "Hoàng Minh Thảo", phone: "0934.551.xxx",
    service: "Thay lõi lọc nước Kangaroo 10 cấp", category: "Đơn thay thế linh kiện",
    address: "Số 31 Nguyễn Chí Thanh, Đống Đa, Hà Nội",
    source: "ktv", cancelledAt: "15:05 24/10", techName: "Đỗ Văn Giang",
    reason: "KTV phát sinh làm thêm 2 giờ tại đơn trước, không kịp di chuyển sang đơn mới.", refund: "none",
  },
  {
    code: "HF-8953", customer: "Vũ Đình Trọng", phone: "0915.662.xxx",
    service: "Sửa máy lọc không khí Sharp", category: "Đơn sửa thiết bị gia dụng",
    address: "Số 90 Tây Sơn, Đống Đa, Hà Nội",
    source: "customer", cancelledAt: "16:45 24/10", techName: "Vũ Duy Anh",
    reason: "Khu vực mất điện đột xuất kéo dài, khách xin hủy để gửi máy bảo hành trung tâm.", refund: "none",
  },
];

export interface CancelledFilter {
  q: string;
  source: CancelSource | "all";
}

export function listCancelled(f: CancelledFilter): CancelledOrder[] {
  const q = f.q.trim().toLowerCase();
  return CANCELLED.filter(
    (c) =>
      (f.source === "all" || c.source === f.source) &&
      (!q || `${c.code} ${c.customer} ${c.techName ?? ""} ${c.service}`.toLowerCase().includes(q)),
  );
}

export const countCancelled = (source: CancelSource | "all") =>
  source === "all" ? CANCELLED.length : CANCELLED.filter((c) => c.source === source).length;