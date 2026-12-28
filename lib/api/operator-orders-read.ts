import "server-only"
import { backendGet } from "./backend-get"
import {
  isObj, listOf, pageInfo, toQueueOrder, type QueueOrder,
} from "@/lib/operator/repair-order-mappers"

/** Trạng thái đơn cho phép nhân viên vận hành mời thợ thủ công */
const MANUAL_ASSIGNABLE = new Set(["WAITING_MANUAL_ASSIGNMENT"])

// GET /operator/repair-orders/manual-assignment (page bắt đầu từ 1, mặc định page_size = 20)
export async function getManualQueue(page = 1, pageSize = 20) {
  const p = Math.max(1, Math.floor(page))
  const raw = await backendGet<unknown>(
    `/operator/repair-orders/manual-assignment?page=${p}&page_size=${pageSize}`,
  )
  const items = listOf(raw).map(toQueueOrder).filter((x): x is QueueOrder => x !== null)
  return { items, ...pageInfo(raw, items.length) }
}

// GET /operator/repair-orders/{id}
// Ném lỗi:
//  - "NOT_FOUND": đơn không tồn tại
//  - "NOT_ASSIGNABLE": đơn tồn tại nhưng không còn ở trạng thái chờ tìm thợ thủ công
//    (đã hết hạn -> NO_TECHNICIAN_FOUND, đã có thợ, đã hủy...)
export async function getDispatchOrder(id: number) {
  const raw = await backendGet<unknown>(`/operator/repair-orders/${encodeURIComponent(String(id))}`)
  if (!isObj(raw)) throw new Error("NOT_FOUND")

  // Phản hồi chi tiết bọc đơn trong khóa `order`; vẫn chấp nhận dạng phẳng.
  const inner = isObj(raw.order) ? (raw.order as Record<string, unknown>) : (raw as Record<string, unknown>)

  const order = toQueueOrder(inner)
  if (!order) throw new Error("NOT_FOUND")

  const status = String(inner.status ?? inner.orderStatus ?? inner.order_status ?? "")
  if (!MANUAL_ASSIGNABLE.has(status)) throw new Error("NOT_ASSIGNABLE")

  return order
}