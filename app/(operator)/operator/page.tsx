import Link from "next/link"
import {
  AlertTriangle, ArrowRight, BadgeCheck, FileCheck2, FileText, Headphones, Landmark, ShieldCheck, Smartphone,
} from "lucide-react"
import { DispatchRequestList } from "@/components/operator/dispatch/dispatch-request-list"
import { TodoPanel, type TodoItem } from "@/components/operator/dashboard/todo-panel"
import { getManualQueue } from "@/lib/api/operator-orders-read"
import { getOperatorTodo } from "@/lib/operator/todo-read"
import type { QueueOrder } from "@/lib/operator/repair-order-mappers"
import { requests } from "@/lib/operator/mock-dashboard"

const statStyle = {
  red: { box: "bg-red-50 border-red-100", icon: "bg-red-100 text-red-500", value: "text-red-600", Icon: AlertTriangle },
  blue: { box: "bg-blue-50 border-blue-100", icon: "bg-blue-100 text-blue-500", value: "text-ink", Icon: FileText },
  purple: { box: "bg-purple-50 border-purple-100", icon: "bg-purple-100 text-purple-500", value: "text-ink", Icon: Headphones },
  green: { box: "bg-green-50 border-green-100", icon: "bg-green-100 text-green-600", value: "text-ink", Icon: ShieldCheck },
}

// Dữ liệu mẫu, chỉ dùng khi mở ?demo=1
function demoData() {
  const processing: number[] = []
  const orders: QueueOrder[] = requests.map((r, i) => {
    const id = Number(String(r.id).replace(/\D/g, "")) * 10 + i
    if (r.state !== "unhandled") processing.push(id)
    return {
      id,
      code: r.id,
      title: r.title,
      customerName: r.customer,
      customerPhone: null,
      address: null,
      area: r.area,
      createdAt: new Date(Date.now() - r.waitMinutes * 60_000).toISOString(),
      expiresAt: null,
      priority: r.note && /gấp/i.test(r.note) ? "URGENT" : null,
      estimate: r.estimate ? Number(String(r.estimate).replace(/\D/g, "")) : null,
      raw: {},
    }
  })
  return { orders, processing }
}

export default async function OperatorOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ demo?: string }>
}) {
  const { demo } = await searchParams
  const isDemo = demo === "1"

  const [queue, todo] = isDemo
    ? [null, null]
    : await Promise.all([
        getManualQueue(1, 5).catch(() => null),
        getOperatorTodo(),
      ])
  const sample = isDemo ? demoData() : null
  const failed = !isDemo && queue === null

  // null = chưa có API hoặc chưa tải được
  /*const stats = [
    { label: "Đơn ngoại lệ", value: queue?.total ?? null, tone: "red" as const, href: "/operator/dispatch" },
    { label: "Hồ sơ KTV chờ duyệt", value: todo?.profiles ?? null, tone: "blue" as const, href: "/operator/technician-approvals" },
    { label: "Hỗ trợ & khiếu nại", value: null, tone: "purple" as const, href: "/operator/support" },
    { label: "Bảo hành sắp đến hạn", value: null, tone: "green" as const, href: "/operator/warranty" },
  ]*/

  const stats = [
    { label: "Đơn ngoại lệ", value: queue?.total ?? null, tone: "red" as const, href: "/operator/dispatch" },
    { label: "Hồ sơ KTV chờ duyệt", value: todo?.profiles ?? null, tone: "blue" as const, href: "/operator/technician-approvals" },
    //{ label: "Hỗ trợ & khiếu nại", value: null, tone: "purple" as const, href: "/operator/support" },
    { label: "Yêu cầu bảo hành chờ xử lý", value: todo?.warranty ?? null, tone: "green" as const, href: "/operator/warranty" },
  ]

  const todoItems: TodoItem[] = [
    { key: "orders", label: "Đơn chưa có thợ nhận", hint: "Cần điều phối thủ công", href: "/operator/dispatch", icon: AlertTriangle, tone: "red", count: queue?.total ?? null },
    { key: "profiles", label: "Duyệt hồ sơ KTV", hint: "Hồ sơ đăng ký mới chờ xét duyệt", href: "/operator/technician-approvals", icon: FileCheck2, tone: "blue", count: todo?.profiles ?? null },
    { key: "specialties", label: "Duyệt nghiệp vụ", hint: "Chuyên môn KTV đăng ký thêm", href: "/operator/technician-approvals", icon: BadgeCheck, tone: "purple", count: todo?.specialties ?? null },
    { key: "bank", label: "Xác thực tài khoản ngân hàng", hint: "Tài khoản nhận tiền của KTV", href: "/operator/bank-verification", icon: Landmark, tone: "amber", count: todo?.bank ?? null },
    { key: "devices", label: "Duyệt thiết bị mới", hint: "Khách đề xuất loại thiết bị chưa có", href: "/operator/device-requests", icon: Smartphone, tone: "green", count: todo?.devices ?? null },
    { key: "complaints", label: "Khiếu nại", hint: "Khiếu nại của khách cần xử lý", href: "/operator/complaints", icon: Headphones, tone: "purple" },
    { key: "warranty", label: "Yêu cầu bảo hành", hint: "Yêu cầu chờ phân công", href: "/operator/warranty", icon: ShieldCheck, tone: "green", count: todo?.warranty ?? null },
  ]

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => {
          const st = statStyle[s.tone]
          return (
            <Link key={s.label} href={s.href} className={`group relative rounded-xl border p-4 transition hover:shadow-sm ${st.box}`}>
              <ArrowRight className="absolute right-4 top-4 size-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
              <div className={`flex size-8 items-center justify-center rounded-lg ${st.icon}`}>
                <st.Icon className="size-4" />
              </div>
              <div className={`mt-3 text-2xl font-bold ${st.value}`}>{s.value ?? "—"}</div>
              <div className="text-xs text-body">{s.label}</div>
            </Link>
          )
        })}
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-3">
          {failed && (
            <p role="alert" className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
              Không tải được danh sách yêu cầu tìm thợ. Vui lòng thử lại sau ít phút.
            </p>
          )}
          <DispatchRequestList
            orders={isDemo ? sample!.orders : (queue?.items ?? [])}
            total={queue?.total}
            demo={isDemo}
            initialProcessing={sample?.processing}
          />
        </div>

        <div className="space-y-4">
          {!isDemo && <TodoPanel items={todoItems} />}
          <aside className="rounded-xl border border-line bg-white p-4 shadow-sm">
            <div className="text-xs font-semibold text-body">THỢ ĐANG ONLINE</div>
            <p className="mt-3 text-sm text-muted">Chưa có dữ liệu thợ đang online.</p>
          </aside>
        </div>
      </div>
    </div>
  )
}