// Lấy thông tin khách, KTV, tổng tiền từ đơn gốc (GET /operator/repair-orders/{id}),
// vì API bảo hành chỉ trả mã đơn. Chỉ cache kết quả thành công.
import { useEffect, useState } from "react"
import { getOrder } from "./order-read"

export interface OrderInfo {
  customer: string | null
  phone: string | null
  service: string | null
  techName: string | null
  techPhone: string | null
  price: number | null
  completedAt: string | null
}

const clean = (v: string | null | undefined) => (!v || v === "—" ? null : v)
const resolved = new Map<string, OrderInfo>()
const inflight = new Map<string, Promise<OrderInfo | null>>()

export function loadOrderInfo(orderId: string): Promise<OrderInfo | null> {
  const hit = resolved.get(orderId)
  if (hit) return Promise.resolve(hit)
  let p = inflight.get(orderId)
  if (!p) {
    p = getOrder(orderId)
      .then((o): OrderInfo => ({
        customer: clean(o.customer),
        phone: clean(o.phone),
        service: clean(o.service),
        techName: clean(o.techName),
        techPhone: clean(o.techPhone),
        price: o.price,
        completedAt: o.completedAt,
      }))
      .then((info) => {
        resolved.set(orderId, info)
        return info
      })
      .catch(() => null)
      .finally(() => inflight.delete(orderId))
    inflight.set(orderId, p)
  }
  return p
}

/** Tải thông tin đơn gốc cho nhiều mã (tối đa 3 request cùng lúc). Trả về hàm tra cứu theo mã đơn. */
export function useOrderInfos(ids: string[]) {
  const [, bump] = useState(0)
  const key = ids.join(",")

  useEffect(() => {
    let alive = true
    const todo = key ? key.split(",").filter((id) => !resolved.has(id)) : []
    let i = 0
    const worker = async () => {
      while (alive && i < todo.length) {
        const id = todo[i++]
        await loadOrderInfo(id)
        if (alive) bump((n) => n + 1)
      }
    }
    void Promise.all([worker(), worker(), worker()])
    return () => {
      alive = false
    }
  }, [key])

  return (id: string | null): OrderInfo | undefined => (id ? resolved.get(id) : undefined)
}