"use client"

import Link from "next/link"
import { useEffect, useRef } from "react"
import { CheckCircle2 } from "lucide-react"
import { getOrder, listOrderHistory } from "@/lib/operator/order-read"
import { fmtDateTime, scheduleLabel, techLabel } from "@/lib/operator/order-types"
import { useAsync } from "@/components/operator/shared/use-async"
import { Card, StatusPill } from "@/components/operator/orders/order-ui"

/** Bước 6: Hoàn tất. Hiển thị trạng thái, thợ đã chọn và lịch sử thật của đơn. */
export function StepDone({ orderId, orderCode, onNew }: { orderId: number; orderCode: string; onNew: () => void }) {
  const id = String(orderId)
  const { data: order, reload } = useAsync((s) => getOrder(id, s), [id])
  const { data: history, reload: reloadHistory } = useAsync((s) => listOrderHistory(id, s), [id])

  // Làm mới mỗi 10 giây
  const reloadRef = useRef(() => {})
  useEffect(() => {
    reloadRef.current = () => {
      reload()
      reloadHistory()
    }
  })
  useEffect(() => {
    const t = setInterval(() => reloadRef.current(), 10_000)
    return () => clearInterval(t)
  }, [])

  const tech = order ? techLabel(order) : null
  const rows: [string, string][] = order
    ? [
        ["Khách hàng", `${order.customer} · ${order.phone}`],
        ["Địa chỉ", order.address],
        ["Thời gian hẹn", scheduleLabel(order)],
        ["Kỹ thuật viên", tech ?? "Chưa chốt thợ"],
      ]
    : []

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <section className="rounded-xl border border-line bg-white p-6 text-center shadow-sm">
        <CheckCircle2 className="mx-auto size-12 text-emerald-500" />
        <h2 className="mt-3 text-xl font-bold text-ink">{tech ? "Đã chọn thợ cho đơn" : "Đơn đang được xử lý"}</h2>
        <p className="mt-1 flex flex-wrap items-center justify-center gap-2 text-sm text-body">
          Mã đơn <b className="text-cta">#{orderCode.replace(/^#/, "")}</b>
          {order && <StatusPill status={order.status} raw={order.statusRaw} />}
        </p>

        {rows.length > 0 && (
          <dl className="mt-5 grid gap-3 text-left text-xs sm:grid-cols-2">
            {rows.map(([k, v]) => (
              <div key={k} className="rounded-lg bg-field/60 px-3 py-2.5">
                <dt className="text-[10px] font-semibold tracking-wider text-muted">{k.toUpperCase()}</dt>
                <dd className="mt-0.5 font-semibold text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <Card className="p-5 shadow-sm">
        <h3 className="text-sm font-bold text-ink">Tiến trình đơn hàng</h3>
        {!history && <p className="mt-3 text-xs text-muted">Đang tải lịch sử…</p>}
        {history && history.length === 0 && <p className="mt-3 text-xs text-muted">Đơn chưa có lịch sử.</p>}
        <ol className="mt-4 space-y-3">
          {history?.map((h) => (
            <li key={h.id} className="grid grid-cols-[110px_1fr] gap-2.5 text-[13px]">
              <time className="text-[11.5px] text-muted">{fmtDateTime(h.at)}</time>
              <span className="text-ink">
                {h.title}
                {h.detail && <span className="block text-[11.5px] text-muted">{h.detail}</span>}
              </span>
            </li>
          ))}
        </ol>
      </Card>

      <div className="flex flex-wrap justify-center gap-3">
        <Link
          href={`/operator/orders/${id}`}
          className="flex h-10 items-center rounded-lg bg-cta px-5 text-sm font-semibold text-white hover:brightness-95"
        >
          Xem chi tiết đơn
        </Link>
        <button
          type="button"
          onClick={onNew}
          className="h-10 rounded-lg border border-line bg-white px-5 text-sm font-semibold text-ink hover:bg-field"
        >
          Tạo đơn mới
        </button>
        <Link
          href="/operator/orders"
          className="flex h-10 items-center rounded-lg border border-line bg-white px-5 text-sm font-semibold text-ink hover:bg-field"
        >
          Về danh sách đơn
        </Link>
      </div>
    </div>
  )
}