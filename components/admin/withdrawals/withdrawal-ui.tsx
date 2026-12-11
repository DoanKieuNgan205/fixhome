const STATUS: Record<string, { label: string; cls: string }> = {
  AWAITING_ADMIN: { label: "Chờ admin", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  AWAITING_TRANSFER: { label: "Chờ chuyển khoản", cls: "bg-blue-50 text-blue-700 border-blue-200" },
  SUCCEEDED: { label: "Thành công", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
}

export function StatusPill({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: `Khác (${status || "—"})`, cls: "bg-slate-100 text-slate-600 border-slate-200" }
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${s.cls}`}>{s.label}</span>
}

export const money = (n: number) => `${new Intl.NumberFormat("vi-VN").format(Number.isFinite(n) ? n : 0)}đ`

export function fmtDateTime(iso: string | null) {
  if (!iso) return "—"
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleString("vi-VN", {
    hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  })
}