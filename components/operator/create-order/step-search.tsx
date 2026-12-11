"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { Loader2, UserSearch } from "lucide-react"
import { getOrder } from "@/lib/operator/order-read"
import { useAsync } from "@/components/operator/shared/use-async"
import { useToast } from "@/components/operator/shared/use-toast"
import { ManualInviteDialog } from "@/components/operator/orders/manual-invite-dialog"
import { MatchingPanel } from "@/components/operator/orders/matching-panel"
import { Card, StatusPill, canManualAssign, isNoTechnician } from "@/components/operator/orders/order-ui"

/**
 * Bước 4: Tìm kiếm thợ. Backend tự tìm thợ và gửi lời mời báo giá,
 * nhân viên theo dõi tiến trình; nếu tự động thất bại thì mời thợ thủ công.
 */
export function StepSearch({ orderId, orderCode }: { orderId: number; orderCode: string }) {
  const id = String(orderId)
  const { show, node } = useToast()
  const { data: order, error, reload } = useAsync((s) => getOrder(id, s), [id])
  const [tick, setTick] = useState(0)
  const [inviting, setInviting] = useState(false)

  // Làm mới trạng thái đơn mỗi 5 giây
  const reloadRef = useRef(reload)
  useEffect(() => {
    reloadRef.current = reload
  })
  useEffect(() => {
    const t = setInterval(() => {
      reloadRef.current()
      setTick((k) => k + 1)
    }, 5000)
    return () => clearInterval(t)
  }, [])

  const manual = order ? canManualAssign(order.statusRaw) : false
  const noTech = order ? isNoTechnician(order.statusRaw) : false

  return (
    <div className="space-y-4">
      <Card className="space-y-4 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-bold text-ink">Đơn #{orderCode.replace(/^#/, "")}</h2>
            {order && <StatusPill status={order.status} raw={order.statusRaw} />}
          </div>
          <Link href={`/operator/orders/${id}`} className="text-xs font-semibold text-cta hover:underline">
            Xem chi tiết đơn
          </Link>
        </div>

        {error && !order && <p role="alert" className="text-xs font-medium text-red-600">{error}</p>}

        {order && manual && (
          <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
            <p className="text-sm font-semibold text-orange-800">Hệ thống chưa tìm được thợ nhận đơn</p>
            <p className="mt-1 text-xs text-orange-700">
              Bạn có thể gọi điện trao đổi với thợ, sau đó gửi lời mời báo giá thủ công cho thợ đó.
            </p>
            <button
              type="button"
              onClick={() => setInviting(true)}
              className="mt-3 inline-flex h-10 items-center gap-2 rounded-lg bg-cta px-4 text-sm font-semibold text-white hover:brightness-95"
            >
              <UserSearch className="size-4" /> Tìm thợ thủ công
            </button>
          </div>
        )}

        {order && noTech && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            Đã hết thời gian tìm thợ và không có thợ nhận đơn. Đơn không còn nhận lời mời.
          </div>
        )}

        {order && !manual && !noTech && order.status === "pending" && (
          <p className="flex items-center gap-2 rounded-xl bg-blue-50 p-4 text-sm text-blue-800">
            <Loader2 className="size-4 animate-spin" />
            Hệ thống đang tìm thợ phù hợp và gửi lời mời báo giá. Khi có thợ báo giá, hệ thống tự chuyển sang bước chọn thợ. Việc chờ có thể lâu, bạn có thể bấm “Thoát, theo dõi sau” và xem lại ở chi tiết đơn.
          </p>
        )}

        {!order && !error && <p className="text-sm text-muted">Đang tải trạng thái đơn…</p>}
      </Card>

      {order?.status === "pending" && <MatchingPanel orderId={id} refreshKey={tick} />}

      {order && (
        <ManualInviteDialog
          key={inviting ? order.id : "closed"}
          target={inviting && manual ? { id: order.id, code: order.code, address: order.address } : null}
          onClose={() => setInviting(false)}
          onSent={(msg) => {
            setInviting(false)
            setTick((k) => k + 1)
            reload()
            show(msg)
          }}
        />
      )}
      {node}
    </div>
  )
}