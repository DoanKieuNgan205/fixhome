// Client chạy ở trình duyệt, gọi qua proxy /api/operator/new-device-requests.
export type DeviceStatus = "pending" | "approved" | "rejected"

export class DeviceApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const BASE = "/api/operator/new-device-requests"
const PAGE_BASE = 0 // backend: page bắt đầu từ 0

// TODO: xác nhận giá trị status thật trên Swagger (đang giả định PENDING / APPROVED / REJECTED)
const STATUS_QUERY: Record<DeviceStatus, string> = { pending: "PENDING", approved: "APPROVED", rejected: "REJECTED" }

type RawRequest = {
  id: number
  category_id?: number | null
  device_name?: string | null
  issue_description?: string | null
  media_ids?: number[] | null
  requested_time_type?: string | null
  scheduled_at?: string | null
  ward_code?: string | null
  address?: string | null
  latitude?: number | null
  longitude?: number | null
  contact_name?: string | null
  contact_phone?: string | null
  customer_note?: string | null
  status?: string | null
  approved_device_type_id?: number | null
  order_id?: number | null
  rejection_reason?: string | null
  reviewed_by_account_id?: number | null
  reviewed_at?: string | null
  created_at?: string | null
}
type RawPage = { content?: RawRequest[]; total_elements?: number; total_pages?: number }

export type DeviceRequest = {
  id: string
  rawStatus: string
  status: DeviceStatus
  categoryId?: number
  deviceName: string
  issue: string
  mediaCount: number
  timeType: string
  scheduledAt?: number
  wardCode: string
  address: string
  lat?: number
  lng?: number
  contactName: string
  contactPhone: string
  note: string
  approvedDeviceTypeId?: number
  orderId?: number
  rejectionReason?: string
  reviewedBy?: number
  reviewedAt?: number
  createdAt: number
}

const ms = (s?: string | null) => {
  const n = s ? Date.parse(s) : NaN
  return Number.isNaN(n) ? undefined : n
}

function statusOf(raw: string): DeviceStatus {
  const s = raw.toUpperCase()
  if (s.includes("APPROV")) return "approved"
  if (s.includes("REJECT")) return "rejected"
  return "pending"
}

function toRequest(r: RawRequest): DeviceRequest {
  const raw = r.status ?? ""
  return {
    id: String(r.id),
    rawStatus: raw,
    status: statusOf(raw),
    categoryId: r.category_id ?? undefined,
    deviceName: r.device_name ?? "",
    issue: r.issue_description ?? "",
    mediaCount: r.media_ids?.length ?? 0,
    timeType: r.requested_time_type ?? "",
    scheduledAt: ms(r.scheduled_at),
    wardCode: r.ward_code ?? "",
    address: r.address ?? "",
    lat: r.latitude ?? undefined,
    lng: r.longitude ?? undefined,
    contactName: r.contact_name ?? "",
    contactPhone: r.contact_phone ?? "",
    note: r.customer_note ?? "",
    approvedDeviceTypeId: r.approved_device_type_id ?? undefined,
    orderId: r.order_id ?? undefined,
    rejectionReason: r.rejection_reason ?? undefined,
    reviewedBy: r.reviewed_by_account_id ?? undefined,
    reviewedAt: ms(r.reviewed_at),
    createdAt: ms(r.created_at) ?? Date.now(),
  }
}

const DEFAULT_MSG: Record<number, string> = {
  400: "Dữ liệu không hợp lệ.",
  403: "Bạn không có quyền thực hiện thao tác này.",
  404: "Không tìm thấy yêu cầu thiết bị.",
  409: "Yêu cầu đã được xử lý bởi nhân viên khác.",
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...init?.headers },
    })
  } catch {
    throw new DeviceApiError(0, "Không kết nối được máy chủ. Vui lòng thử lại.")
  }
  const text = await res.text()
  let body: unknown = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    /* không phải JSON */
  }
  if (!res.ok) {
    const b = body as { message?: string } | null
    throw new DeviceApiError(res.status, b?.message || DEFAULT_MSG[res.status] || `Lỗi máy chủ (${res.status}).`)
  }
  return body as T
}

export async function listRequests(p: { status?: DeviceStatus; page: number; size: number }) {
  const qs = new URLSearchParams({ page: String(p.page - 1 + PAGE_BASE), size: String(p.size) })
  if (p.status) qs.set("status", STATUS_QUERY[p.status])
  const r = await call<RawPage>(`?${qs}`)
  return {
    items: (r.content ?? []).map(toRequest),
    total: r.total_elements ?? 0,
    totalPages: Math.max(1, r.total_pages ?? 1),
  }
}

/** Số lượng theo trạng thái (mỗi trạng thái 1 lần gọi, size=1). */
export async function countByStatus(): Promise<Record<DeviceStatus, number>> {
  const [pending, approved, rejected] = await Promise.all(
    (["pending", "approved", "rejected"] as const).map((status) => listRequests({ status, page: 1, size: 1 })),
  )
  return { pending: pending.total, approved: approved.total, rejected: rejected.total }
}

export async function getRequest(id: string): Promise<DeviceRequest> {
  return toRequest(await call<RawRequest>(`/${encodeURIComponent(id)}`))
}

/** Duyệt: backend thêm thiết bị vào danh mục + tạo đơn tìm thợ. Không có body. */
export async function approveRequest(id: string): Promise<{ orderId?: number; orderCode?: string }> {
  const r = await call<{ repair_order?: { id?: number; order_code?: string } }>(`/${encodeURIComponent(id)}/approve`, { method: "POST" })
  return { orderId: r.repair_order?.id, orderCode: r.repair_order?.order_code }
}

export async function rejectRequest(id: string, reason: string): Promise<void> {
  await call(`/${encodeURIComponent(id)}/reject`, { method: "POST", body: JSON.stringify({ reason: reason.slice(0, 1000) }) })
}