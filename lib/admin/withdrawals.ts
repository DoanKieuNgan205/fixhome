// Dữ liệu mẫu + hàm giả lập cho màn Rút tiền KTV (chưa có API thật).
// Khi có backend, thay các hàm bên dưới bằng fetch tới API.

/*export type WithdrawalStatus =
  | "pending_admin"
  | "awaiting_transfer"
  | "completed"
  | "rejected"
  | "failed"

export const STATUS_LABEL: Record<WithdrawalStatus, string> = {
  pending_admin: "Chờ admin",
  awaiting_transfer: "Chờ chuyển khoản",
  completed: "Thành công",
  rejected: "Từ chối",
  failed: "Thất bại",
}

export type TabKey = "all" | "pending_admin" | "awaiting_transfer" | "completed" | "other"

export const TABS: { key: TabKey; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "pending_admin", label: "Chờ admin" },
  { key: "awaiting_transfer", label: "Chờ chuyển khoản" },
  { key: "completed", label: "Thành công" },
  { key: "other", label: "Khác (Từ chối)" },
]

export function inTab(w: Withdrawal, tab: TabKey): boolean {
  if (tab === "all") return true
  if (tab === "other") return w.status === "rejected" || w.status === "failed"
  return w.status === tab
}

export type Withdrawal = {
  code: string
  ktvName: string
  ktvId: number
  rating: number
  area: string
  bank: string
  accountMasked: string
  accountName: string
  branch: string
  amount: number
  availableAfter: number
  createdAt: string // ISO
  status: WithdrawalStatus
  rejectReason?: string
  transferContent?: string
  // Chỉ để demo hộp thoại lỗi QR 
  qrBlocked?: { code: string; message: string }
}

export const DAILY_LIMIT = 5_000_000

export function fmtVnd(n: number): string {
  return new Intl.NumberFormat("vi-VN").format(n) + "đ"
}

export function fmtDateTime(iso: string): string {
  const d = new Date(iso)
  const p = (x: number) => String(x).padStart(2, "0")
  return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`
}

function mk(
  code: string, ktvName: string, ktvId: number, bank: string, acc: string,
  amount: number, createdAt: string, status: WithdrawalStatus, extra: Partial<Withdrawal> = {},
): Withdrawal {
  return {
    code, ktvName, ktvId, bank, accountMasked: `****${acc}`, accountName: ktvName.toUpperCase(),
    branch: "Thăng Long", rating: 4.9, area: "Cầu Giấy, Hà Nội", amount,
    availableAfter: 1_850_000, createdAt, status, ...extra,
  }
}

const store = new Map<string, Withdrawal>(
  [
    mk("WD-20261202-018", "Trần Văn Cường", 8842, "Techcombank", "6789", 2_500_000, "2026-12-02T10:32:00", "pending_admin", { rating: 4.95 }),
    mk("WD-20261202-017", "Lê Tuấn Tú", 7772, "Vietcombank", "4321", 4_150_000, "2026-12-02T09:48:00", "pending_admin", {
      qrBlocked: { code: "SEC_VAL_ERR_BANK_MISMATCH", message: "Tên chủ tài khoản không khớp với tên KTV đã đăng ký. Không thể tạo mã VietQR." },
    }),
    mk("WD-20261202-015", "Ngô Gia Bảo", 6821, "MB Bank", "8898", 1_800_000, "2026-12-02T08:15:00", "pending_admin"),
    mk("WD-20261201-098", "Phạm Văn Quý", 6815, "Vietcombank", "1092", 6_200_000, "2026-12-01T17:20:00", "awaiting_transfer", { transferContent: "FIXHOME WD098 K6815" }),
    mk("WD-20261201-094", "Đặng Quốc Tuấn", 7719, "Techcombank", "9932", 3_800_000, "2026-12-01T15:02:00", "awaiting_transfer", { transferContent: "FIXHOME WD094 K7719" }),
    mk("WD-20261130-082", "Vũ Đình Dũng", 8851, "BIDV", "5544", 5_000_000, "2026-11-30T11:40:00", "completed"),
    mk("WD-20261130-079", "Trần Hữu Hùng", 6970, "MB Bank", "2233", 2_100_000, "2026-11-30T09:10:00", "completed"),
    mk("WD-20261129-063", "Hoàng Mạnh Cầm", 6812, "Techcombank", "7711", 1_200_000, "2026-11-29T14:25:00", "rejected", { rejectReason: "Lỗi đối chiếu tên" }),
  ].map((w) => [w.code, w]),
)

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function getWithdrawals(): Promise<Withdrawal[]> {
  await delay(150)
  return [...store.values()]
}

export async function getWithdrawal(code: string): Promise<Withdrawal | null> {
  await delay(150)
  return store.get(code) ?? null
}

export class QrError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

export async function createVietQr(code: string): Promise<Withdrawal> {
  await delay(500)
  const w = store.get(code)
  if (!w) throw new QrError("NOT_FOUND", "Không tìm thấy yêu cầu rút tiền.")
  if (w.qrBlocked) throw new QrError(w.qrBlocked.code, w.qrBlocked.message)
  const next: Withdrawal = {
    ...w,
    status: "awaiting_transfer",
    transferContent: w.transferContent ?? `FIXHOME WD${w.code.slice(-3)} K${w.ktvId}`,
  }
  store.set(code, next)
  return next
}

export async function confirmTransferred(code: string): Promise<Withdrawal> {
  await delay(400)
  const w = store.get(code)
  if (!w) throw new QrError("NOT_FOUND", "Không tìm thấy yêu cầu rút tiền.")
  const next: Withdrawal = { ...w, status: "completed" }
  store.set(code, next)
  return next
}

export type Check = { label: string; ok: boolean; note: string }

export function buildChecks(w: Withdrawal): Check[] {
  return [
    { label: "Đúng yêu cầu và đúng KTV", ok: true, note: `KTV #${w.ktvId} – ${w.ktvName}` },
    {
      label: "Số tiền trong hạn mức ngày",
      ok: w.amount <= DAILY_LIMIT,
      note: `${fmtVnd(w.amount)} / hạn mức ${fmtVnd(DAILY_LIMIT)}`,
    },
    {
      label: "Ngân hàng khớp với hồ sơ",
      ok: !w.qrBlocked,
      note: w.qrBlocked ? "Tên chủ tài khoản không khớp" : `${w.bank} ${w.accountMasked}`,
    },
    { label: "Tài khoản đã xác minh", ok: w.status !== "rejected", note: w.status === "rejected" ? "Chưa xác minh" : "Đã xác minh" },
  ]
}*/

// lib/admin/withdrawals.ts
// Lớp dữ liệu rút tiền KTV (chạy ở trình duyệt, gọi qua /api/admin/wallet/withdrawals).
import {
  confirmTransfer as apiConfirm,
  createVietQr as apiQr,
  getWithdrawal as apiGet,
  listWithdrawals,
  withdrawalErrorMessage,
  type AdminWithdrawal,
} from "@/lib/api/admin-withdrawals-client"
import { ActionError } from "@/lib/api/repair-order-actions-client"

export type WithdrawalStatus = "pending_admin" | "awaiting_transfer" | "completed" | "other"

export type Withdrawal = {
  code: string // withdrawal_id
  ktvId: string
  bank: string
  bankCode: string
  accountMasked: string
  amount: number
  createdAt: string | null
  reviewedAt: string | null
  completedAt: string | null
  transferContent: string | null // bank_transfer_memo, chỉ có sau khi tạo VietQR
  status: WithdrawalStatus
  rawStatus: string
}

export type WithdrawalPageView = {
  items: Withdrawal[]
  page: number // bắt đầu từ 0
  totalPages: number
  totalElements: number
  first: boolean
  last: boolean
}

export type TabKey = "all" | WithdrawalStatus

export const STATUS_LABEL: Record<WithdrawalStatus, string> = {
  pending_admin: "Chờ admin",
  awaiting_transfer: "Chờ chuyển khoản",
  completed: "Thành công",
  other: "Khác",
}

export const TABS: { key: TabKey; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "pending_admin", label: "Chờ admin" },
  { key: "awaiting_transfer", label: "Chờ chuyển khoản" },
  { key: "completed", label: "Thành công" },
  { key: "other", label: "Khác" },
]

export const inTab = (w: Withdrawal, tab: TabKey) => tab === "all" || w.status === tab

export const fmtVnd = (n: number) => `${new Intl.NumberFormat("vi-VN").format(Number.isFinite(n) ? n : 0)}đ`

export function fmtDateTime(iso: string | null): string {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "—"
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh", hourCycle: "h23",
      hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric",
    }).formatToParts(d).map((x) => [x.type, x.value]),
  )
  return `${p.hour}:${p.minute} ${p.day}/${p.month}/${p.year}`
}

const BANKS: Record<string, string> = {
  TCB: "Techcombank", VCB: "Vietcombank", MB: "MB Bank", MBB: "MB Bank", BIDV: "BIDV",
  ACB: "ACB", VPB: "VPBank", CTG: "VietinBank", ICB: "VietinBank", TPB: "TPBank",
  STB: "Sacombank", AGR: "Agribank", VBA: "Agribank",
}

function statusOf(raw: string): WithdrawalStatus {
  if (raw === "AWAITING_ADMIN") return "pending_admin"
  if (raw === "AWAITING_TRANSFER") return "awaiting_transfer"
  if (raw === "SUCCEEDED") return "completed"
  return "other" // trạng thái khác hoặc chưa biết: chỉ cho xem
}

function toWithdrawal(a: AdminWithdrawal): Withdrawal {
  const w = a.withdrawal
  return {
    code: w.id,
    ktvId: a.technicianId,
    bank: BANKS[w.bankCode.toUpperCase()] ?? w.bankCode,
    bankCode: w.bankCode,
    accountMasked: w.maskedAccount,
    amount: w.amount,
    createdAt: w.requestedAt,
    reviewedAt: a.reviewedAt,
    completedAt: w.completedAt,
    transferContent: a.memo,
    status: statusOf(w.status),
    rawStatus: w.status,
  }
}

const isAbort = (e: unknown) => e instanceof DOMException && e.name === "AbortError"

/** Lỗi thao tác tạo QR / xác nhận, đã đổi sang thông báo tiếng Việt. */
export class QrError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.name = "QrError"
    this.code = code
  }
}
const toQrError = (e: unknown) =>
  new QrError(e instanceof ActionError ? `HTTP_${e.status}` : "NETWORK", withdrawalErrorMessage(e))

/** GET /admin/wallet/withdrawals?page=&page_size= (page bắt đầu từ 0, mới nhất trước). */
export async function getWithdrawals(page: number, pageSize: number, signal?: AbortSignal): Promise<WithdrawalPageView> {
  try {
    const r = await listWithdrawals(page, pageSize, signal)
    return {
      items: r.items.map(toWithdrawal),
      page: r.page,
      totalPages: Math.max(1, r.totalPages),
      totalElements: r.totalElements,
      first: r.first,
      last: r.last,
    }
  } catch (e) {
    if (isAbort(e)) throw e
    throw new Error(withdrawalErrorMessage(e))
  }
}

/** GET /admin/wallet/withdrawals/{id}. Trả null khi không tìm thấy. */
export async function getWithdrawal(code: string, signal?: AbortSignal): Promise<Withdrawal | null> {
  try {
    return toWithdrawal(await apiGet(code, signal))
  } catch (e) {
    if (isAbort(e)) throw e
    if (e instanceof ActionError && e.status === 404) return null
    throw new Error(withdrawalErrorMessage(e))
  }
}

/**
 * POST .../vietqr trả ảnh PNG, sau đó tải lại chi tiết để lấy trạng thái mới và nội dung chuyển khoản.
 * Người gọi phải URL.revokeObjectURL(qrUrl) khi đóng dialog.
 */
export async function createVietQr(code: string): Promise<{ withdrawal: Withdrawal; qrUrl: string }> {
  let blob: Blob
  try {
    blob = await apiQr(code)
  } catch (e) {
    throw toQrError(e)
  }
  const qrUrl = URL.createObjectURL(blob)
  try {
    const w = await getWithdrawal(code)
    if (!w) throw new QrError("HTTP_404", "Không tìm thấy yêu cầu rút.")
    return { withdrawal: w, qrUrl }
  } catch (e) {
    URL.revokeObjectURL(qrUrl)
    throw e instanceof QrError ? e : new QrError("RELOAD", e instanceof Error ? e.message : "Không tải lại được chi tiết.")
  }
}

/** POST .../confirm-transfer, rồi tải lại chi tiết. Trạng thái cuối do backend quyết định. */
export async function confirmTransferred(code: string): Promise<Withdrawal> {
  try {
    await apiConfirm(code)
  } catch (e) {
    throw toQrError(e)
  }
  const w = await getWithdrawal(code)
  if (!w) throw new QrError("HTTP_404", "Không tìm thấy yêu cầu rút.")
  return w
}