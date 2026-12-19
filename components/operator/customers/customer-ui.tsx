// components/operator/customers/customer-ui.tsx
import { Star, TriangleAlert } from "lucide-react"
import { STATUS_LABEL, type CustStatus } from "@/lib/operator/customer-types"

export function VipBadge() {
  return <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700"><Star className="size-2.5 fill-current" />VIP</span>
}

const ST: Record<CustStatus, string> = {
  active: "bg-emerald-50 text-emerald-700", suspended: "bg-amber-50 text-amber-700", banned: "bg-red-50 text-red-600",
}
const DOT: Record<CustStatus, string> = { active: "bg-emerald-500", suspended: "bg-amber-500", banned: "bg-red-500" }

export function AccountBadge({ status }: { status: CustStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${ST[status]}`}>
      <i className={`size-1.5 rounded-full ${DOT[status]}`} />{STATUS_LABEL[status]}
    </span>
  )
}

export function ComplaintCount({ n }: { n: number }) {
  if (n === 0) return <span className="text-muted">0</span>
  if (n === 1) return <span className="font-semibold text-ink">1</span>
  return <span className="inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-xs font-bold text-amber-700"><TriangleAlert className="size-3" />{n}</span>
}