// Client (trình duyệt) cho xác thực tài khoản ngân hàng KTV.
// Không ghi log số tài khoản, không lưu vào localStorage.
import { ActionError } from "./repair-order-actions-client"

const BASE = "/api/operator/bank-accounts"

export interface PendingAccount {
  id: string // bankAccountId
  technicianId: string
  bankCode: string
  bankName: string
  maskedAccount: string
  fullAccountNumber: string // chỉ hiển thị trong ngăn kiểm tra
  declaredHolder: string
  createdAt: string | null
}

export interface PendingPage {
  items: PendingAccount[]
  page: number // bắt đầu từ 0
  pageSize: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export interface VerifyInput {
  bankCode: string
  accountNumber: string
  accountHolder: string
  source: string // hiện chỉ dùng MANUAL_REVIEW
  evidence?: string
}

export interface VerifyResult {
  verified: boolean
  maskedAccount: string | null
  verifiedAt: string | null
}

type Raw = Record<string, unknown>
const s = (v: unknown) => (v == null || v === "" ? null : String(v))
const obj = (v: unknown): Raw => (v && typeof v === "object" ? (v as Raw) : {})

const BANKS: Record<string, string> = {
  TCB: "Techcombank", VCB: "Vietcombank", MB: "MB Bank", MBB: "MB Bank", BIDV: "BIDV",
  ACB: "ACB", VPB: "VPBank", CTG: "VietinBank", ICB: "VietinBank", TPB: "TPBank",
  STB: "Sacombank", AGR: "Agribank", VBA: "Agribank",
}

export const maskAccount = (n: string) => (n.length > 4 ? `****${n.slice(-4)}` : "****")

function toPending(r: unknown): PendingAccount | null {
  const o = obj(r)
  const id = s(o.id)
  const technicianId = s(o.technician_id)
  if (!id || !technicianId) return null
  const bankCode = s(o.bank_code) ?? ""
  const full = s(o.account_number) ?? ""
  return {
    id,
    technicianId,
    bankCode,
    bankName: BANKS[bankCode.toUpperCase()] ?? bankCode,
    maskedAccount: maskAccount(full),
    fullAccountNumber: full,
    declaredHolder: s(o.account_holder) ?? "",
    createdAt: s(o.created_at),
  }
}

async function request(url: string, init?: RequestInit): Promise<Raw> {
  let res: Response
  try {
    res = await fetch(url, { cache: "no-store", ...init })
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e
    throw new Error("NETWORK")
  }
  const text = await res.text()
  let json: Raw | null = null
  try {
    json = text ? (JSON.parse(text) as Raw) : null
  } catch {
    json = null
  }
  if (!res.ok) {
    const m = json && (json.message ?? json.detail)
    throw new ActionError(m ? String(m) : "", res.status)
  }
  return json ?? {}
}

/** GET /operator/bank-accounts/pending-verification (page bắt đầu từ 0) */
export async function listPending(page: number, pageSize: number, signal?: AbortSignal): Promise<PendingPage> {
  const qs = new URLSearchParams({ page: String(page), page_size: String(pageSize) })
  const r = await request(`${BASE}/pending-verification?${qs}`, { signal })
  const content = Array.isArray(r.content) ? r.content : []
  const items = content.map(toPending).filter((x): x is PendingAccount => x !== null)
  return {
    items,
    page: Number(r.page ?? page),
    pageSize: Number(r.page_size ?? pageSize),
    totalElements: Number(r.total_elements ?? items.length),
    totalPages: Number(r.total_pages ?? 1),
    first: r.first !== false,
    last: r.last !== false,
  }
}

/** POST .../verify. Chỉ coi là đã xác thực khi backend trả verified: true. */
export async function verifyAccount(technicianId: string, bankAccountId: string, v: VerifyInput): Promise<VerifyResult> {
  const r = await request(`${BASE}/${encodeURIComponent(technicianId)}/${encodeURIComponent(bankAccountId)}/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      bank_code: v.bankCode,
      account_number: v.accountNumber,
      account_holder: v.accountHolder,
      source: v.source,
      evidence: v.evidence || undefined,
    }),
  })
  return { verified: r.verified === true, maskedAccount: s(r.masked_account_number), verifiedAt: s(r.verified_at) }
}

/** POST .../revoke-verification (lý do bắt buộc, tối đa 500 ký tự). */
export async function revokeAccount(technicianId: string, bankAccountId: string, reason: string): Promise<VerifyResult> {
  const r = await request(`${BASE}/${encodeURIComponent(technicianId)}/${encodeURIComponent(bankAccountId)}/revoke-verification`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  })
  return { verified: r.verified === true, maskedAccount: s(r.masked_account_number), verifiedAt: s(r.verified_at) }
}

export function bankErrorMessage(e: unknown): string {
  if (e instanceof ActionError) {
    if (e.status === 401) return "Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại."
    if (e.status === 403) return "Bạn không có quyền thực hiện thao tác này."
    if (e.status === 404) return "Không tìm thấy tài khoản ngân hàng."
    return "Hệ thống chưa phản hồi. Hãy tải lại danh sách để kiểm tra trạng thái trước khi thử lại."
  }
  if (e instanceof Error && e.message === "NETWORK") return "Không kết nối được máy chủ. Kiểm tra mạng rồi tải lại danh sách."
  return "Có lỗi xảy ra, vui lòng thử lại."
}