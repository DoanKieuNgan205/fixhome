import type { ReactNode } from "react"
import { IdCard, LockKeyhole } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"

function StatCard({ title, value, unit, icon, iconClass, isLoading = false }: {
  title: string; value?: number; unit: string; icon: ReactNode; iconClass: string; isLoading?: boolean
}) {
  return (
    <div className="flex min-h-32 flex-col rounded-xl border border-white bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <p className="pt-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{title}</p>
        <span className={`rounded-lg p-2 ${iconClass}`}>{icon}</span>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        {isLoading ? (
          <div role="status" aria-busy="true">
            <span className="sr-only">Đang tải thống kê…</span>
            <Skeleton className="h-9 w-12" />
          </div>
        ) : <span className="text-3xl font-bold tracking-tight text-ink">{value ?? "—"}</span>}
        <span className="text-xs text-slate-500">{unit}</span>
      </div>
    </div>
  )
}

export function OperatorStats({ total, suspended, isLoading = false }: {
  total?: number; suspended?: number; isLoading?: boolean
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <StatCard
        title="Kết quả danh sách"
        value={total}
        isLoading={isLoading}
        unit="nhân sự"
        icon={<IdCard className="size-4" />}
        iconClass="bg-indigo-50 text-slate-500"
      />
      <StatCard
        title="Tài khoản tạm ngưng"
        value={suspended}
        unit="tài khoản"
        icon={<LockKeyhole className="size-4" />}
        iconClass="bg-red-100 text-red-600"
      />
    </div>
  )
}