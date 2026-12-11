"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { RefreshCw, Search } from "lucide-react"
import { listWithdrawals, withdrawalErrorMessage, type WithdrawalPage } from "@/lib/api/admin-withdrawals-client"
import { StatusPill, fmtDateTime, money } from "./withdrawal-ui"

const PAGE_SIZE = 20
type Tab = "all" | "AWAITING_ADMIN" | "AWAITING_TRANSFER" | "SUCCEEDED" | "other"
const KNOWN = ["AWAITING_ADMIN", "AWAITING_TRANSFER", "SUCCEEDED"]
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

export function WithdrawalList() {
  const [page, setPage] = useState(0)
  const [data, setData] = useState<WithdrawalPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [tab, setTab] = useState<Tab>("all")
  const [q, setQ] = useState("")
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    setLoading(true)
    setError("")
    listWithdrawals(page, PAGE_SIZE, ctrl.signal)
      .then((d) => !ctrl.signal.aborted && setData(d))
      .catch((e) => !ctrl.signal.aborted && setError(withdrawalErrorMessage(e)))
      .finally(() => !ctrl.signal.aborted && setLoading(false))
    return () => ctrl.abort()
  }, [page, tick])

  const items = data?.items ?? []

  // Số liệu chỉ tính trên trang đang tải (API chưa có thống kê tổng)
  const stats = useMemo(() => {
    let admin = 0, transfer = 0, done = 0, pending = 0, other = 0
    for (const it of items) {
      const s = it.withdrawal.status
      if (s === "AWAITING_ADMIN") admin++
      else if (s === "AWAITING_TRANSFER") transfer++
      else if (s === "SUCCEEDED") done++
      else other++
      if (s === "AWAITING_ADMIN" || s === "AWAITING_TRANSFER") pending += it.withdrawal.amount
    }
    return { admin, transfer, done, other, pending }
  }, [items])

  // Lọc trên các dòng đã tải, vì API chưa có tham số status/keyword
  const rows = useMemo(() => {
    const kw = norm(q.trim())
    return items.filter((it) => {
      const s = it.withdrawal.status
      if (tab === "other" ? KNOWN.includes(s) : tab !== "all" && s !== tab) return false
      if (kw && !norm(`${it.withdrawal.id} ${it.technicianId} ${it.withdrawal.bankCode}`).includes(kw)) return false
      return true
    })
  }, [items, tab, q])

  const tabs: { id: Tab; label: string; n?: number }[] = [
    { id: "all", label: "Tất cả", n: items.length },
    { id: "AWAITING_ADMIN", label: "Chờ admin", n: stats.admin },
    { id: "AWAITING_TRANSFER", label: "Chờ chuyển khoản", n: stats.transfer },
    { id: "SUCCEEDED", label: "Thành công", n: stats.done },
    { id: "other", label: "Khác", n: stats.other },
  ]

  const th = "whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-[11px] font-semibold uppercase text-slate-500"

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Rút tiền KTV</h1>
          <p className="text-xs text-muted">Đối soát và giải ngân ví kỹ thuật viên</p>
        </div>
        <button
          type="button"
          aria-label="Tải lại"
          onClick={() => setTick((t) => t + 1)}
          className="grid size-9 place-items-center rounded-lg border border-line bg-white hover:bg-slate-50"
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat tone="amber" value={stats.admin} label="Chờ admin xử lý" />
        <Stat tone="blue" value={stats.transfer} label="Chờ chuyển khoản" />
        <Stat tone="green" value={stats.done} label="Đã thành công" />
        <Stat tone="slate" value={money(stats.pending)} label="Tổng tiền đang chờ rút" />
      </div>
      <p className="-mt-3 text-[11px] text-muted">Số liệu và bộ lọc áp dụng trên trang đang tải.</p>

      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
              tab === t.id ? "border-orange-300 bg-orange-50 text-orange-600" : "border-line bg-white text-ink hover:bg-slate-50"
            }`}
          >
            {t.label} <span className="ml-1 opacity-70">{t.n}</span>
          </button>
        ))}
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm theo mã yêu cầu, mã KTV…"
          className="h-10 w-full rounded-lg border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-cta"
        />
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          <span>{error}</span>
          <button type="button" onClick={() => setTick((t) => t + 1)} className="font-semibold underline">Thử lại</button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] border-collapse text-[13px]">
            <thead>
              <tr>
                <th className={th}>Mã yêu cầu</th>
                <th className={th}>KTV</th>
                <th className={th}>Ngân hàng & tài khoản</th>
                <th className={`${th} text-right`}>Số tiền</th>
                <th className={th}>Thời gian tạo</th>
                <th className={th}>Trạng thái</th>
                <th className={`${th} text-center`}>Thao tác</th>
              </tr>
            </thead>
            <tbody className={loading ? "opacity-60" : ""}>
              {loading && !data && (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-muted">Đang tải danh sách…</td></tr>
              )}
              {!loading && !error && rows.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-muted">Không có yêu cầu nào khớp.</td></tr>
              )}
              {rows.map((it) => {
                const w = it.withdrawal
                const href = `/admin/withdrawals/${encodeURIComponent(w.id)}`
                const action =
                  w.status === "AWAITING_ADMIN" ? { label: "Xem / xử lý", primary: true }
                  : w.status === "AWAITING_TRANSFER" ? { label: "Tiếp tục xử lý", primary: false }
                  : w.status === "SUCCEEDED" ? { label: "Xem kết quả", primary: false }
                  : { label: "Xem", primary: false }
                return (
                  <tr key={w.id} className="border-t border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-3.5 font-bold text-ink">{w.id}</td>
                    <td className="px-3 py-3.5">KTV #{it.technicianId}</td>
                    <td className="px-3 py-3.5">
                      <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold">{w.bankCode}</span>
                      <span className="font-mono text-xs">{w.maskedAccount}</span>
                    </td>
                    <td className="px-3 py-3.5 text-right font-bold text-ink">{money(w.amount)}</td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-xs text-muted">{fmtDateTime(w.requestedAt)}</td>
                    <td className="px-3 py-3.5"><StatusPill status={w.status} /></td>
                    <td className="px-3 py-3.5 text-center">
                      <Link
                        href={href}
                        className={`inline-flex h-8 items-center rounded-lg px-3 text-xs font-semibold ${
                          action.primary ? "bg-cta text-white hover:opacity-90" : "border border-line bg-white hover:bg-slate-50"
                        }`}
                      >
                        {action.label}
                      </Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {data && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-muted">
            <span>{data.totalElements} yêu cầu · Trang {data.page + 1}/{Math.max(1, data.totalPages)}</span>
            <div className="flex gap-2">
              <button type="button" disabled={data.first || loading} onClick={() => setPage((p) => Math.max(0, p - 1))} className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40">Trước</button>
              <button type="button" disabled={data.last || loading} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40">Sau</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function Stat({ tone, value, label }: { tone: "amber" | "blue" | "green" | "slate"; value: number | string; label: string }) {
  const cls = {
    amber: "border-orange-100 bg-orange-50", blue: "border-blue-100 bg-blue-50",
    green: "border-emerald-100 bg-emerald-50", slate: "border-line bg-white",
  }[tone]
  return (
    <div className={`rounded-xl border p-4 ${cls}`}>
      <p className="text-2xl font-bold text-ink">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  )
}