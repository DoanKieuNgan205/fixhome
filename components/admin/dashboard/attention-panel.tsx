import Link from "next/link"
import { ArrowRight, BellRing, CheckCircle2 } from "lucide-react"

export type AttentionItem = {
  key: string
  label: string
  hint: string
  href: string
  tone: "orange" | "blue" | "red" | "amber"
  count: number | null // null = không tải được
}

const TONE = {
  orange: "bg-orange-50 text-orange-700 ring-orange-200",
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
}

export function AttentionPanel({ items }: { items: AttentionItem[] }) {
  const todo = items.filter((i) => (i.count ?? 0) > 0)
  const failed = items.filter((i) => i.count === null)
  const total = todo.reduce((s, i) => s + (i.count ?? 0), 0)

  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      <h3 className="flex items-center gap-2.5 text-sm font-bold text-ink">
        <span className="flex size-8 items-center justify-center rounded-lg bg-orange-50 text-cta"><BellRing className="size-4" /></span>
        Cần xử lý
        {total > 0 && <span className="rounded-full bg-cta px-2 py-0.5 text-xs font-bold text-white">{total}</span>}
      </h3>

      {todo.length === 0 && failed.length < items.length && (
        <p className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 className="size-4" /> Không có việc nào đang chờ bạn xử lý.
        </p>
      )}

      {todo.length > 0 && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {todo.map((i) => (
            <li key={i.key}>
              <Link href={i.href} className="group flex h-full items-center gap-3 rounded-xl border border-line p-3.5 transition hover:border-cta/40 hover:bg-orange-50/40">
                <span className={`grid min-w-11 place-items-center rounded-lg px-2 py-2 text-lg font-bold ring-1 ${TONE[i.tone]}`}>{i.count}</span>
                <span className="min-w-0 flex-1">
                  <b className="block text-sm text-ink">{i.label}</b>
                  <span className="block text-xs text-muted">{i.hint}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-cta" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {failed.length > 0 && (
        <p className="mt-3 text-xs text-muted">Chưa tải được: {failed.map((f) => f.label).join(", ")}. Tải lại trang để thử lại.</p>
      )}
    </section>
  )
}