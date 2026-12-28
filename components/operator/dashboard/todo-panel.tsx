import Link from "next/link"
import { ArrowRight, type LucideIcon } from "lucide-react"
import { AutoRefresh } from "./auto-refresh"

export type TodoItem = {
  key: string
  label: string
  hint: string
  href: string
  icon: LucideIcon
  tone: "red" | "blue" | "amber" | "purple" | "green"
  /** number = số thật, null = chưa tải được, undefined = chưa có nguồn số liệu */
  count?: number | null
}

const tone = {
  red: "bg-red-50 text-red-600",
  blue: "bg-blue-50 text-blue-600",
  amber: "bg-amber-50 text-amber-600",
  purple: "bg-purple-50 text-purple-600",
  green: "bg-emerald-50 text-emerald-600",
}

function Count({ count }: { count: TodoItem["count"] }) {
  if (count === undefined) {
    return <span className="rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-muted">Mở</span>
  }
  if (count === null) {
    return <span title="Không tải được" className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">Lỗi</span>
  }
  if (count === 0) return <span className="px-2 text-xs text-muted">0</span>
  return <span className="min-w-6 rounded-full bg-red-500 px-2 py-0.5 text-center text-xs font-bold text-white">{count}</span>
}

export function TodoPanel({ items }: { items: TodoItem[] }) {
  const total = items.reduce((sum, i) => sum + (i.count ?? 0), 0)
  const sorted = [...items].sort((a, b) => (b.count ?? 0) - (a.count ?? 0))

  return (
    <section className="rounded-xl border border-line bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold text-body">
          VIỆC CẦN XỬ LÝ
          {total > 0 && <span className="rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{total}</span>}
        </div>
        <AutoRefresh />
      </div>

      <ul className="mt-3 space-y-1">
        {sorted.map((i) => (
          <li key={i.key}>
            <Link
              href={i.href}
              className="group flex items-center gap-3 rounded-xl border border-transparent p-2.5 transition hover:border-line hover:bg-field/60"
            >
              <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tone[i.tone]}`}>
                <i.icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-ink">{i.label}</span>
                <span className="block truncate text-[11px] text-muted">{i.hint}</span>
              </span>
              <Count count={i.count} />
              <ArrowRight className="size-3.5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500" />
            </Link>
          </li>
        ))}
      </ul>

      {total === 0 && items.some((i) => typeof i.count === "number") && (
        <p className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">Không có việc tồn đọng.</p>
      )}
    </section>
  )
}