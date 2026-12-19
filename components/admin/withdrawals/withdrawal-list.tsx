"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { CheckCircle2, ChevronLeft, ChevronRight, Download, Hourglass, Inbox, RefreshCw, Search, Send, Wallet } from "lucide-react"
import {
  TABS, STATUS_LABEL, fmtDateTime, fmtVnd, getWithdrawals, inTab,
  type TabKey, type Withdrawal, type WithdrawalPageView,
} from "@/lib/admin/withdrawals"
import { BankChip, KtvAvatar, StatusPill } from "./withdrawal-ui"

const PAGE_SIZE = 20

function actionLabel(w: Withdrawal) {
  if (w.status === "pending_admin") return "Xem / xử lý"
  if (w.status === "awaiting_transfer") return "Tiếp tục xử lý"
  if (w.status === "completed") return "Xem kết quả"
  return "Xem"
}

export function WithdrawalList() {
  const [page, setPage] = useState(0)
  const [data, setData] = useState<WithdrawalPageView | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [tick, setTick] = useState(0)
  const [tab, setTab] = useState<TabKey>("all")
  const [q, setQ] = useState("")

  useEffect(() => {
    const ctrl = new AbortController()
    setLoading(true)
    setError("")
    getWithdrawals(page, PAGE_SIZE, ctrl.signal)
      .then((d) => !ctrl.signal.aborted && setData(d))
      .catch((e) => !ctrl.signal.aborted && setError(e instanceof Error ? e.message : "Không tải được danh sách."))
      .finally(() => !ctrl.signal.aborted && setLoading(false))
    return () => ctrl.abort()
  }, [page, tick])

  const list = useMemo(() => data?.items ?? [], [data])

  const stats = useMemo(() => {
    const pending = list.filter((w) => w.status === "pending_admin")
    return {
      pending: pending.length,
      transferring: list.filter((w) => w.status === "awaiting_transfer").length,
      completed: list.filter((w) => w.status === "completed").length,
      pendingSum: pending.reduce((s, w) => s + w.amount, 0),
    }
  }, [list])

  const rows = useMemo(() => {
    const k = q.trim().toLowerCase()
    return list.filter((w) => inTab(w, tab) && (!k || w.code.toLowerCase().includes(k) || w.ktvId.toLowerCase().includes(k)))
  }, [list, tab, q])

  function exportCsv() {
    const head = ["Mã yêu cầu", "Mã KTV", "Ngân hàng", "Tài khoản", "Số tiền", "Thời gian tạo", "Trạng thái"]
    const lines = rows.map((w) =>
      [w.code, w.ktvId, w.bank, w.accountMasked, w.amount, fmtDateTime(w.createdAt), STATUS_LABEL[w.status]]
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(","),
    )
    const blob = new Blob(["﻿" + [head.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "rut-tien-ktv.csv"
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Rút tiền KTV</h1>
          <p className="mt-1 text-sm text-slate-500">Duyệt và chuyển khoản các yêu cầu rút ví của kỹ thuật viên.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Tải lại"
            onClick={() => setTick((t) => t + 1)}
            className="grid size-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50"
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={!rows.length}
            title="Xuất các dòng đang hiển thị"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
          >
            <Download className="size-4" /> Xuất file
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<Hourglass className="size-5" />} tone="amber" label="Chờ admin duyệt" value={String(stats.pending)} />
        <StatCard icon={<Send className="size-5" />} tone="blue" label="Chờ chuyển khoản" value={String(stats.transferring)} />
        <StatCard icon={<CheckCircle2 className="size-5" />} tone="green" label="Đã thành công" value={String(stats.completed)} />
        <StatCard icon={<Wallet className="size-5" />} tone="orange" label="Tổng tiền chờ duyệt" value={fmtVnd(stats.pendingSum)} highlight />
      </div>
      <p className="-mt-3 text-[11px] text-slate-400">Số liệu, tab và tìm kiếm áp dụng trên trang đang tải ({list.length} dòng).</p>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" onClick={() => setTick((t) => t + 1)} className="font-semibold underline">Thử lại</button>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="inline-flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
            {TABS.map((t) => {
              const n = list.filter((w) => inTab(w, t.key)).length
              const on = tab === t.key
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                    on ? "bg-white text-orange-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {t.label}
                  <span className={`rounded-full px-1.5 text-[11px] ${on ? "bg-orange-100 text-orange-600" : "bg-slate-200 text-slate-500"}`}>{n}</span>
                </button>
              )
            })}
          </div>
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo mã yêu cầu, mã KTV…"
              className="h-10 w-72 rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition focus:border-orange-400 focus:bg-white focus:ring-2 focus:ring-orange-100"
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                {["Mã yêu cầu", "KTV", "Ngân hàng & tài khoản", "Số tiền", "Thời gian tạo", "Trạng thái", "Thao tác"].map((h, i) => (
                  <th key={h} className={`px-5 py-3 ${i === 3 ? "text-right" : ""} ${i === 6 ? "text-center" : ""}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className={`divide-y divide-slate-100 ${loading && data ? "opacity-60" : ""}`}>
              {loading && !data &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }).map((__, j) => (
                      <td key={j} className="px-5 py-4"><div className="h-4 animate-pulse rounded bg-slate-100" /></td>
                    ))}
                  </tr>
                ))}
              {!loading && !error && rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center">
                    <div className="mx-auto grid size-12 place-items-center rounded-full bg-slate-100 text-slate-400"><Inbox className="size-6" /></div>
                    <p className="mt-3 font-semibold text-slate-700">Không có yêu cầu nào</p>
                    <p className="text-xs text-slate-500">Thử đổi tab hoặc từ khóa tìm kiếm.</p>
                  </td>
                </tr>
              )}
              {rows.map((w) => (
                <tr key={w.code} className="transition hover:bg-orange-50/40">
                  <td className="px-5 py-4 font-semibold text-slate-900">#{w.code}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2.5">
                      <KtvAvatar id={w.ktvId} />
                      <span className="font-medium text-slate-800">KTV #{w.ktvId}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <BankChip bank={w.bank} />
                      <span className="font-mono text-xs text-slate-600">{w.accountMasked}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right text-[15px] font-bold text-slate-900">{fmtVnd(w.amount)}</td>
                  <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">{fmtDateTime(w.createdAt)}</td>
                  <td className="px-5 py-4"><StatusPill status={w.status} raw={w.rawStatus} /></td>
                  <td className="px-5 py-4 text-center">
                    <Link
                      href={`/admin/withdrawals/${encodeURIComponent(w.code)}`}
                      className={`inline-flex h-9 items-center whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition ${
                        w.status === "pending_admin"
                          ? "bg-orange-500 text-white shadow-sm shadow-orange-500/20 hover:bg-orange-600"
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {actionLabel(w)}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {data && (
          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
            <span>{data.totalElements} yêu cầu</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={data.first || loading} onClick={() => setPage((p) => Math.max(0, p - 1))} aria-label="Trang trước" className="rounded-lg border border-slate-200 p-1.5 transition hover:bg-slate-50 disabled:opacity-40">
                <ChevronLeft className="size-4" />
              </button>
              <span className="min-w-12 text-center text-xs font-medium">{data.page + 1} / {data.totalPages}</span>
              <button type="button" disabled={data.last || loading} onClick={() => setPage((p) => p + 1)} aria-label="Trang sau" className="rounded-lg border border-slate-200 p-1.5 transition hover:bg-slate-50 disabled:opacity-40">
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const TONE = {
  amber: "bg-amber-50 text-amber-600",
  blue: "bg-blue-50 text-blue-600",
  green: "bg-emerald-50 text-emerald-600",
  orange: "bg-orange-50 text-orange-600",
}

function StatCard({
  icon, tone, label, value, highlight,
}: { icon: React.ReactNode; tone: keyof typeof TONE; label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <span className={`grid size-12 shrink-0 place-items-center rounded-xl ${TONE[tone]}`}>{icon}</span>
      <div className="min-w-0">
        <div className="text-xs font-medium text-slate-500">{label}</div>
        <div className={`truncate text-2xl font-bold ${highlight ? "text-orange-600" : "text-slate-900"}`}>{value}</div>
      </div>
    </div>
  )
}