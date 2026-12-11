// Client (trình duyệt) cho quản lý rút tiền KTV của admin.
//   GET  /admin/wallet/withdrawals?page=0&page_size=20
//   GET  /admin/wallet/withdrawals/{id}
//   POST /admin/wallet/withdrawals/{id}/vietqr            (trả ảnh PNG)
//   POST /admin/wallet/withdrawals/{id}/confirm-transfer
import { ActionError } from "./repair-order-actions-client"

const BASE = "/api/admin/wallet/withdrawals"
const enc = (id: string) => encodeURIComponent(id)

export interface Withdrawal {
  id: string
  amount: number
  status: string
  bankCode: string
  maskedAccount: string
  requestedAt: string | null
  completedAt: string | null
}

export interface AdminWithdrawal {
  technicianId: string
  withdrawal: Withdrawal
  reviewedAt: string | null
  memo: string | null
}

export interface WithdrawalPage {
  items: AdminWithdrawal[]
  page: number // bắt đầu từ 0
  pageSize: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

type Raw = Record<string, unknown>
const str = (v: unknown) => (v == null ? "" : String(v))
const strOrNull = (v: unknown) => (v == null || v === "" ? null : String(v))

function toWithdrawal(r: unknown): Withdrawal {
  const o = (r && typeof r === "object" ? r : {}) as Raw
  return {
    id: str(o.withdrawal_id ?? o.id),
    amount: Number(o.amount ?? 0),
    status: str(o.status),
    bankCode: str(o.bank_code),
    maskedAccount: str(o.masked_account_number),
    requestedAt: strOrNull(o.requested_at),
    completedAt: strOrNull(o.completed_at),
  }
}

function toAdmin(r: unknown): AdminWithdrawal {
  const o = (r && typeof r === "object" ? r : {}) as Raw
  return {
    technicianId: str(o.technician_id),
    withdrawal: toWithdrawal(o.withdrawal),
    reviewedAt: strOrNull(o.reviewed_at),
    memo: strOrNull(o.bank_transfer_memo),
  }
}

async function call(url: string, init?: RequestInit): Promise<Response> {
  let res: Response
  try {
    res = await fetch(url, { cache: "no-store", ...init })
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e
    throw new Error("NETWORK")
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "")
    let msg = ""
    try {
      const j = JSON.parse(text) as Raw
      const m = j.message ?? j.detail
      msg = m ? String(m) : ""
    } catch {
      /* body không phải JSON */
    }
    throw new ActionError(msg, res.status)
  }
  return res
}

export async function listWithdrawals(page: number, pageSize: number, signal?: AbortSignal): Promise<WithdrawalPage> {
  const qs = new URLSearchParams({ page: String(page), page_size: String(pageSize) })
  const r = (await (await call(`${BASE}?${qs}`, { signal })).json()) as Raw
  const content = Array.isArray(r.content) ? r.content : []
  return {
    items: content.map(toAdmin),
    page: Number(r.page ?? page),
    pageSize: Number(r.page_size ?? pageSize),
    totalElements: Number(r.total_elements ?? content.length),
    totalPages: Number(r.total_pages ?? 1),
    first: r.first !== false,
    last: r.last !== false,
  }
}

export async function getWithdrawal(id: string, signal?: AbortSignal): Promise<AdminWithdrawal> {
  return toAdmin(await (await call(`${BASE}/${enc(id)}`, { signal })).json())
}

/** Tạo VietQR. Lần gọi đầu có thể chuyển trạng thái sang AWAITING_TRANSFER. Trả về ảnh PNG. */
export async function createVietQr(id: string, signal?: AbortSignal): Promise<Blob> {
  return (await call(`${BASE}/${enc(id)}/vietqr`, { method: "POST", signal })).blob()
}

/** Xác nhận đã chuyển khoản thủ công. Chỉ backend quyết định trạng thái cuối. */
export async function confirmTransfer(id: string): Promise<Withdrawal> {
  return toWithdrawal(await (await call(`${BASE}/${enc(id)}/confirm-transfer`, { method: "POST" })).json())
}

export function withdrawalErrorMessage(e: unknown): string {
  if (e instanceof ActionError) {
    if (e.status === 401) return "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại."
    if (e.status === 403) return "Chỉ tài khoản ADMIN mới thực hiện được thao tác này."
    if (e.status === 404) return "Không tìm thấy yêu cầu rút."
    if (e.status === 400 || e.status === 409) {
      return `${e.message || "Yêu cầu không còn ở trạng thái phù hợp"}. Hãy tải lại chi tiết rồi mới thử lại.`
    }
    return "Hệ thống chưa phản hồi. Hãy tải lại chi tiết để xem trạng thái hiện tại trước khi thử lại."
  }
  if (e instanceof Error && e.message === "NETWORK") return "Không kết nối được máy chủ. Kiểm tra mạng rồi tải lại chi tiết."
  return "Có lỗi xảy ra, vui lòng thử lại."
}