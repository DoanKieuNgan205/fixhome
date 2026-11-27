// components/operator/violations/violation-ui.tsx
import { AlertTriangle, Ban, CircleDollarSign, ShieldAlert, UserX, XCircle, FileWarning } from "lucide-react"
import type { ReactNode } from "react"
import { SOURCE_LABEL, V_SHORT, type SourceKind, type VType } from "@/lib/operator/customer-violation-types"
import type { CustStatus } from "@/lib/operator/customer-types"

const TYPE_STYLE: Record<VType, { cls: string; icon: ReactNode }> = {
  unpaid: { cls: "bg-orange-50 text-orange-700", icon: <CircleDollarSign className="size-3" /> },
  harassment: { cls: "bg-red-50 text-red-600", icon: <AlertTriangle className="size-3" /> },
  repeated_cancel: { cls: "bg-red-50 text-red-600", icon: <XCircle className="size-3" /> },
  fake_info: { cls: "bg-amber-50 text-amber-700", icon: <FileWarning className="size-3" /> },
  fraud: { cls: "bg-violet-50 text-violet-700", icon: <ShieldAlert className="size-3" /> },
  other: { cls: "bg-slate-100 text-slate-600", icon: <Ban className="size-3" /> },
}
export function TypeChip({ type }: { type: VType }) {
  const s = TYPE_STYLE[type]
  return <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${s.cls}`}>{s.icon}{V_SHORT[type]}</span>
}

const SRC: Record<SourceKind, string> = { ktv: "bg-orange-50 text-orange-700", system: "bg-blue-50 text-blue-700", staff: "bg-slate-100 text-slate-600" }
export function SourceChip({ kind }: { kind: SourceKind }) {
  return <span className={`rounded px-2 py-0.5 text-[11px] font-semibold ${SRC[kind]}`}>{SOURCE_LABEL[kind]}</span>
}

export function CustStatusBadge({ status }: { status: CustStatus }) {
  const m = { active: ["bg-emerald-50 text-emerald-700", "bg-emerald-500", "Hoạt động"], suspended: ["bg-amber-50 text-amber-700", "bg-amber-500", "Tạm khóa"], banned: ["bg-red-50 text-red-600", "bg-red-500", "Đã khóa"] }[status]
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${m[0]}`}><i className={`size-1.5 rounded-full ${m[1]}`} />{m[2]}</span>
}

export { UserX }