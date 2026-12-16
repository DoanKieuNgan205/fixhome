// Client (trình duyệt) cho yêu cầu bảo hành của nhân viên vận hành.
//   GET  /operator/warranty-requests               hàng chờ
//   GET  /operator/warranty-requests/{id}          chi tiết + lịch sử phân công
//   POST /operator/warranty-requests/{id}/assign   phân công KTV thay thế
//   POST /operator/warranty-requests/{id}/close    đóng hoặc hủy
//   GET  /operator/warranty-requests/{id}/payout   tiền thanh toán cho KTV thay thế
//   POST /operator/warranty-requests/{id}/payout/confirm  ghi nhận đã chuyển khoản thủ công
//
// TODO (chưa kiểm chứng với Swagger): tên trường trong toWarranty()/toPayout() và body trong
// assignWarranty()/closeWarranty()/confirmPayout() đều là phỏng đoán. Chỉnh trong file này.
import { ActionError } from "./repair-order-actions-client"

const BASE = "/api/operator/warranty-requests"
const PAGE_BASE = 1 // TODO: đối chiếu Swagger (page bắt đầu từ 0 hay 1). Trang đầu không gửi tham số nên vẫn chạy.

export type Stage = "waiting" | "processing" | "done" | "cancelled" | "other"

export interface HistoryEvent {
  at: string | null
  text: string
  tone: "normal" | "danger"
}

export interface Warranty {
  id: string
  code: string
  rawStatus: string
  stage: Stage
  createdAt: string | null
  issue: string
  customerName: string
  customerPhone: string
  orderId: string | null
  orderCode: string | null
  serviceName: string | null
  orderCompletedAt: string | null
  warrantyStart: string | null
  warrantyEnd: string | null
  daysLeft: number | null
  orderTotal: number | null
  originalTechId: string | null
  originalTechName: string | null
  originalTechRating: number | null
  replacementTechId: string | null
  replacementTechName: string | null
  preferredTime: string | null
  deviceName: string | null
  address: string | null
  scheduledAt: string | null
  mediaUrls: string[]
  history: HistoryEvent[]
}

export interface WarrantyPage {
  items: Warranty[]
  page: number // 0-based theo giao diện
  totalPages: number
  totalElements: number
  first: boolean
  last: boolean
}

export interface Payout {
  amount: number | null
  status: string
  technicianName: string | null
  paidAt: string | null
  canConfirm: boolean
  technicianId: string | null
  reference: string | null
}

type Raw = Record<string, unknown>
const obj = (v: unknown): Raw => (v && typeof v === "object" ? (v as Raw) : {})
const dig = (o: Raw, path: string): unknown =>
  path.split(".").reduce<unknown>((a, k) => (a && typeof a === "object" ? (a as Raw)[k] : undefined), o)
const pick = (o: Raw, ...paths: string[]): string | null => {
  for (const p of paths) {
    const v = dig(o, p)
    if (v !== undefined && v !== null && v !== "") return String(v)
  }
  return null
}
const num = (v: string | null) => (v === null || Number.isNaN(Number(v)) ? null : Number(v))

export function stageOf(raw: string): Stage {
  const s = raw.toUpperCase()
  if (/CANCEL|REJECT|EXPIRE/.test(s)) return "cancelled"
  if (/COMPLET|CLOSE|RESOLV|DONE|PAID/.test(s)) return "done"
  if (/WAIT|PENDING|UNASSIGN|OPEN|NEW/.test(s)) return "waiting"
  if (/ASSIGN|PROGRESS|PROCESS|SCHEDUL|ACCEPT/.test(s)) return "processing"
  return "other"
}

const daysUntil = (iso: string | null) => {
  if (!iso) return null
  const t = new Date(iso).getTime()
  return Number.isNaN(t) ? null : Math.ceil((t - Date.now()) / 86_400_000)
}

const EVENT_LABEL: Record<string, string> = {
  ASSIGNED: "Đã giao cho KTV",
  ACKNOWLEDGED: "KTV đã xác nhận",
  REJECTED: "KTV từ chối",
  DECLINED: "KTV từ chối",
  TIMEOUT: "KTV không phản hồi",
  EXPIRED: "Quá hạn phản hồi",
  CANCELLED: "Đã hủy",
  COMPLETED: "Đã hoàn tất",
  SCHEDULED: "Đã lên lịch",
  CREATED: "Tạo yêu cầu",
}

function toEvents(o: Raw): HistoryEvent[] {
  const arr = [o.assignments, o.history, o.events, o.timeline, o.assignment_history].find(Array.isArray) as unknown[] | undefined
  return (arr ?? [])
        .map((e): HistoryEvent => {
      const x = obj(e)
      const rawText =
        pick(x, "description", "message", "note", "title") ??
        [pick(x, "action", "event_type", "status"), pick(x, "technician_name", "technician.name")].filter(Boolean).join(" · ")
      return {
        at: pick(x, "created_at", "at", "timestamp", "occurred_at"),
        text: EVENT_LABEL[rawText.toUpperCase()] ?? (rawText || "Cập nhật"),
        tone: /REJECT|DECLIN|CANCEL|TIMEOUT|EXPIRE|TỪ CHỐI|HỦY/i.test(rawText) ? "danger" : "normal",
      }
    })
    .sort((a, b) => (a.at ?? "").localeCompare(b.at ?? ""))
}

function toWarranty(r: unknown): Warranty | null {
  const o = obj(r)
  const id = pick(o, "id", "warranty_request_id", "request_id")
  if (!id) return null
  const raw = pick(o, "status") ?? ""
  const end = pick(o, "warranty_end_at", "warranty_expires_at", "warranty_end_date", "order.warranty_end_at")
  const media = [o.media_thumbnail_urls, o.media_urls, o.media, o.attachments, o.images].find(Array.isArray) as unknown[] | undefined
  const assigned = pick(o, "assigned_technician_id", "replacement_technician_id")
  const original = pick(o, "original_technician_id")
  return {
    id,
    code: pick(o, "request_code", "code") ?? `#${id}`,
    rawStatus: raw,
    stage: stageOf(raw),
    createdAt: pick(o, "created_at", "requested_at"),
    issue: pick(o, "issue_description", "description", "reason", "customer_note") ?? "—",
    customerName: pick(o, "customer_name", "customer.full_name", "customer.name") ?? "",
    customerPhone: pick(o, "customer_phone", "customer.phone", "customer.masked_phone") ?? "",
    orderId: pick(o, "order_id", "repair_order_id", "order.id"),
    orderCode: pick(o, "order_code", "repair_order_code", "order.order_code", "order.code"),
    serviceName: pick(o, "device_name", "service_name", "category_name", "order.service_name"),
    orderCompletedAt: pick(o, "order_completed_at", "completed_at", "order.completed_at"),
    warrantyStart: pick(o, "warranty_start_at", "warranty_start_date", "order.warranty_start_at"),
    warrantyEnd: end,
    daysLeft: daysUntil(end),
    orderTotal: num(pick(o, "order_total", "final_amount", "order.final_amount")),
    originalTechId: original,
    originalTechName: pick(o, "original_technician_name", "original_technician.name", "original_technician.full_name"),
    originalTechRating: num(pick(o, "original_technician_rating", "original_technician.rating")),
    replacementTechId: assigned && assigned !== original ? assigned : null,
    replacementTechName: pick(o, "replacement_technician_name", "replacement_technician.name"),
    preferredTime: pick(o, "preferred_time", "preferred_at"),
    scheduledAt: pick(o, "scheduled_at"),
    deviceName: pick(o, "device_name"),
    address: pick(o, "short_address", "address"),
    mediaUrls: (media ?? [])
      .map((m) => (typeof m === "string" ? m : pick(obj(m), "url", "media_url", "file_url")))
      .filter((x): x is string => !!x),
    history: toEvents(o),
  }
}

function toPayout(r: unknown): Payout | null {
  const o = obj(r)
  if (!Object.keys(o).length) return null
  const status = pick(o, "status", "payout_status") ?? ""
  const s = status.toUpperCase()
  const paidAt = pick(o, "paid_at", "confirmed_at")
  return {
    amount: num(pick(o, "amount", "payout_amount", "total_amount")),
    status,
    technicianName: null, // API chỉ trả technician_id; tên lấy thêm ở giao diện nếu cần
    technicianId: pick(o, "technician_id"),
    paidAt,
    reference: pick(o, "payment_reference"),
    // Chưa có paid_at thì coi như chưa chuyển. TODO: xác nhận các giá trị status thật khi có dữ liệu.
    canConfirm: !paidAt && !/PAID|DONE|SUCCEED|CONFIRMED|COMPLETE|CANCEL/.test(s),
  }
}

async function request(url: string, init?: RequestInit): Promise<unknown> {
  let res: Response
  try {
    res = await fetch(url, { cache: "no-store", ...init })
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e
    throw new Error("NETWORK")
  }
  const text = await res.text()
  let json: unknown = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = null
  }
  if (!res.ok) {
    const o = obj(json)
    throw new ActionError(pick(o, "message", "detail") ?? "", res.status)
  }
  return json
}

const post = (url: string, body: Raw) =>
  request(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })

/** GET /operator/warranty-requests. Chấp nhận cả mảng lẫn đối tượng phân trang. */
export async function listWarranty(page: number, pageSize: number, signal?: AbortSignal): Promise<WarrantyPage> {
  const qs = new URLSearchParams({ page_size: String(pageSize) })
  if (page > 0) qs.set("page", String(PAGE_BASE + page)) // trang đầu dùng mặc định của backend
  const raw = await request(`${BASE}?${qs}`, { signal })
  const o = obj(raw)
  const arr = Array.isArray(raw) ? raw : (["content", "items", "data"].map((k) => o[k]).find(Array.isArray) as unknown[] | undefined) ?? []
  const items = arr.map(toWarranty).filter((x): x is Warranty => x !== null)
  return {
    items,
    page,
    totalPages: Math.max(1, Number(o.total_pages ?? 1) || 1),
    totalElements: Number(o.total_elements ?? items.length) || items.length,
    first: o.first !== false,
    last: o.last !== false,
  }
}

export async function getWarranty(id: string, signal?: AbortSignal): Promise<Warranty | null> {
  try {
    return toWarranty(await request(`${BASE}/${encodeURIComponent(id)}`, { signal }))
  } catch (e) {
    if (e instanceof ActionError && e.status === 404) return null
    throw e
  }
}

/** Trả null khi chưa có khoản thanh toán (404 hoặc rỗng). */
export async function getPayout(id: string, signal?: AbortSignal): Promise<Payout | null> {
  try {
    return toPayout(await request(`${BASE}/${encodeURIComponent(id)}/payout`, { signal }))
  } catch (e) {
    if (e instanceof ActionError && e.status === 404) return null
    throw e
  }
}

/** TODO: xác nhận tên trường body với Swagger. */
export async function assignWarranty(id: string, v: { technicianId: string; note?: string }) {
  const t = Number(v.technicianId)
  await post(`${BASE}/${encodeURIComponent(id)}/assign`, {
    technician_id: Number.isInteger(t) ? t : v.technicianId,
    note: v.note || undefined,
  })
}

/**
 * POST .../close, body { status, reason }.
 * Schema: status chỉ nhận "CANCELLED" hoặc "REJECTED"; reason tối đa 1000 ký tự.
 */
export async function closeWarranty(id: string, v: { mode: "reject" | "cancel"; reason: string }) {
  await post(`${BASE}/${encodeURIComponent(id)}/close`, {
    status: v.mode === "cancel" ? "CANCELLED" : "REJECTED",
    reason: v.reason.slice(0, 1000),
  })
}


/** Thao tác tài chính: ghi nhận đã chuyển khoản thủ công. Body theo Schema chỉ có payment_reference. */
export async function confirmPayout(id: string, v: { reference: string }) {
  await post(`${BASE}/${encodeURIComponent(id)}/payout/confirm`, {
    payment_reference: v.reference,
  })
}

export function warrantyErrorMessage(e: unknown): string {
  if (e instanceof ActionError) {
    if (e.status === 401) return "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại."
    if (e.status === 403) return "Bạn không có quyền thực hiện thao tác này."
    if (e.status === 404) return "Không tìm thấy yêu cầu bảo hành."
    if (e.status === 400 || e.status === 409 || e.status === 422) {
      const m = e.message && !/^(VALIDATION|CONFLICT|NOT_FOUND)$/.test(e.message) ? e.message : "Yêu cầu không còn ở trạng thái phù hợp"
      return `${m}. Hãy tải lại chi tiết rồi mới thử lại.`
    }
    return "Hệ thống chưa phản hồi. Hãy tải lại để xem trạng thái hiện tại trước khi thử lại."
  }
  if (e instanceof Error && e.message === "NETWORK") return "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại."
  return "Có lỗi xảy ra, vui lòng thử lại."
}