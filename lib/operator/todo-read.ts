import "server-only"
import { PROFILE_STATUS } from "@/lib/admin/operator-application-utils"
import { backendGet } from "@/lib/api/backend-get"
import { getSpecialtyReview, getTechnicianApplications } from "@/lib/api/operator-technicians-read"

export type OperatorTodo = {
  profiles: number | null
  specialties: number | null
  bank: number | null
  devices: number | null
  warranty: number | null
}

type Raw = Record<string, unknown>

async function safeCount(fn: () => Promise<number | null | undefined>): Promise<number | null> {
  try {
    const n = await fn()
    return typeof n === "number" && Number.isFinite(n) ? n : null
  } catch (e) {
    console.error("[getOperatorTodo]", e)
    return null
  }
}

// Phản hồi phân trang kiểu Spring: total_elements, nếu thiếu thì đếm content
const totalOf = (r: Raw): number | null => {
  if (r.total_elements != null) return Number(r.total_elements)
  return Array.isArray(r.content) ? r.content.length : null
}

// Giống stageOf trong warranty-client: chỉ lấy trạng thái "chờ phân công"
const WARRANTY_FINISHED = /CANCEL|REJECT|EXPIRE|COMPLET|CLOSE|RESOLV|DONE|PAID/
const WARRANTY_WAITING = /WAIT|PENDING|UNASSIGN|OPEN|NEW/

/** Số việc cần duyệt. null nghĩa là chưa tải được (hiện "Lỗi" ở giao diện). */
export async function getOperatorTodo(): Promise<OperatorTodo> {
  const [profiles, specialties, bank, devices, warranty] = await Promise.all([
    safeCount(async () =>
      (await getTechnicianApplications({ pageSize: 1, status: PROFILE_STATUS.pending })).total_items),
    safeCount(async () =>
      (await getSpecialtyReview({ status: "pending", pageSize: 1, withNames: false })).counts.pending),
    // GET /operator/bank-accounts/pending-verification (page từ 0)
    safeCount(async () =>
      totalOf(await backendGet<Raw>("/operator/bank-accounts/pending-verification?page=0&page_size=1"))),
    // GET /operator/new-device-requests (page từ 0, tham số size). "PENDING" chưa đối chiếu Swagger.
    safeCount(async () =>
      totalOf(await backendGet<Raw>("/operator/new-device-requests?status=PENDING&page=0&size=1"))),
    // GET /operator/warranty-requests: lấy 100 dòng đầu và đếm các dòng đang chờ phân công
    safeCount(async () => {
      const raw = await backendGet<unknown>("/operator/warranty-requests?page_size=100")
      const o = (raw && typeof raw === "object" ? raw : {}) as Raw
      const arr = Array.isArray(raw)
        ? raw
        : ((["content", "items", "data"].map((k) => o[k]).find(Array.isArray) as unknown[] | undefined) ?? [])
      return arr.filter((x) => {
        const s = String((x as Raw | null)?.status ?? "").toUpperCase()
        return !WARRANTY_FINISHED.test(s) && WARRANTY_WAITING.test(s)
      }).length
    }),
  ])
  return { profiles, specialties, bank, devices, warranty }
}