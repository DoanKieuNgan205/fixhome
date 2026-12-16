"use client"

import { useEffect, useMemo, useState } from "react"
import { ChevronLeft, ChevronRight, RefreshCw, Search } from "lucide-react"
import { bankErrorMessage, listPending, type PendingAccount, type PendingPage } from "@/lib/api/bank-verification-client"
import { useToast } from "@/components/operator/shared/use-toast"
import { VerifyDrawer } from "./verify-drawer"

const PAGE_SIZE = 20
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

function waitInfo(iso: string | null) {
  const d = iso ? new Date(iso) : null
  if (!d || Number.isNaN(d.getTime())) return { label: "—", time: "", late: false }
  const mins = Math.max(0, Math.floor((Date.now() - d.getTime()) / 60000))
  const time = new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Ho_Chi_Minh",
  }).format(d)
  const label =
    mins < 60 ? `${Math.max(1, mins)} phút trước`
    : mins < 1440 ? `${Math.floor(mins / 60)} giờ trước`
    : `${Math.floor(mins / 1440)} ngày trước`
  return { label, time, late: mins >= 2 * 1440 }
}

export function BankVerificationList() {
  const { show, node } = useToast()
  const [data, setData] = useState<PendingPage | null>(null)
  const [page, setPage] = useState(0) // bắt đầu từ 0
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [tick, setTick] = useState(0)
  const [q, setQ] = useState("")
  const [bank, setBank] = useState("")
  const [selected, setSelected] = useState<PendingAccount | null>(null)

  useEffect(() => {
    const ctrl = new AbortController()
    setLoading(true)
    setError("")
    listPending(page, PAGE_SIZE, ctrl.signal)
      .then((r) => {
        if (ctrl.signal.aborted) return
        // Trang hiện tại hết dòng (vừa xử lý xong) thì lùi về trang cuối còn dữ liệu
        if (r.items.length === 0 && page > 0) {
          setPage(Math.max(0, r.totalPages - 1))
          return
        }
        setData(r)
      })
      .catch((e) => !ctrl.signal.aborted && setError(bankErrorMessage(e)))
      .finally(() => !ctrl.signal.aborted && setLoading(false))
    return () => ctrl.abort()
  }, [page, tick])

  const reload = () => setTick((t) => t + 1)
  const list = useMemo(() => data?.items ?? [], [data])
  const banks = useMemo(() => Array.from(new Set(list.map((a) => a.bankName).filter(Boolean))).sort(), [list])

  // Tìm và lọc ngân hàng áp dụng trên trang đang tải (API chưa có tham số lọc)
  const rows = useMemo(() => {
    const k = norm(q.trim())
    return list.filter((a) => {
      if (bank && a.bankName !== bank) return false
      if (!k) return true
      return norm(`${a.technicianId} ${a.declaredHolder}`).includes(k)
    })
  }, [list, q, bank])

  const total = data?.totalElements ?? 0
  const th = "px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500"

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Xác thực tài khoản ngân hàng</h1>
        <button
          type="button"
          aria-label="Tải lại"
          onClick={reload}
          className="grid size-9 place-items-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Chỉ "Chờ xác thực" có API. Các số còn lại chờ backend bổ sung */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat value={String(total)} label="Chờ xác thực" />
        <Stat value="—" label="Đã xác thực" muted />
        <Stat value="—" label="Đã thu hồi" muted />
        <Stat value="—" label="KTV đang chờ rút tiền" muted />
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="rounded-full bg-slate-900 px-4 py-1.5 text-sm font-semibold text-white">
          Chờ xác thực <span className="ml-1 rounded-full bg-orange-500 px-1.5 text-xs">{total}</span>
        </span>
        <button type="button" disabled title="Chưa có API" className="rounded-full border border-slate-200 px-4 py-1.5 text-sm font-semibold text-slate-400">Đã xác thực</button>
        <button type="button" disabled title="Chưa có API" className="rounded-full border border-slate-200 px-4 py-1.5 text-sm font-semibold text-slate-400">Đã thu hồi</button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-3">
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo mã KTV, tên chủ tài khoản…"
              className="h-10 w-80 rounded-lg border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-orange-400"
            />
          </label>
          <select value={bank} onChange={(e) => setBank(e.target.value)} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm">
            <option value="">Tất cả ngân hàng</option>
            {banks.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>

        {error && (
          <div role="alert" className="m-3 flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            <span>{error}</span>
            <button type="button" onClick={reload} className="font-semibold underline">Thử lại</button>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr>
                <th className={th}>Kỹ thuật viên</th>
                <th className={th}>Ngân hàng</th>
                <th className={th}>Số tài khoản</th>
                <th className={th}>Tên chủ tài khoản</th>
                <th className={th}>Thời gian thêm</th>
                <th className={`${th} text-center`}>Thao tác</th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-slate-100 ${loading && data ? "opacity-60" : ""}`}>
              {loading && !data && <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">Đang tải…</td></tr>}
              {!loading && !error && rows.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">Không có tài khoản nào đang chờ xác thực.</td></tr>
              )}
              {rows.map((a) => {
                const w = waitInfo(a.createdAt)
                return (
                  <tr key={`${a.technicianId}-${a.id}`} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
                          {a.technicianId.slice(-2)}
                        </span>
                        <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[12px] font-semibold text-orange-600">KTV #{a.technicianId}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3"><span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{a.bankName || a.bankCode}</span></td>
                    <td className="px-4 py-3 font-mono text-slate-700">{a.maskedAccount}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{a.declaredHolder || "—"}</td>
                    <td className="px-4 py-3">
                      <div className={w.late ? "font-semibold text-red-600" : "text-slate-800"}>
                        {w.late ? `Đã chờ ${w.label.replace(" trước", "")}` : w.label}
                      </div>
                      {w.time && <div className="text-xs text-slate-500">({w.time})</div>}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => setSelected(a)}
                        className="h-9 rounded-lg bg-orange-500 px-4 text-xs font-semibold text-white hover:bg-orange-600"
                      >
                        Kiểm tra
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {data && (
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
            <span>Hiển thị {rows.length} trên tổng số {total} tài khoản</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={data.first || loading} onClick={() => setPage((p) => Math.max(0, p - 1))} aria-label="Trang trước" className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40">
                <ChevronLeft className="size-4" />
              </button>
              <span>{data.page + 1} / {Math.max(1, data.totalPages)}</span>
              <button type="button" disabled={data.last || loading} onClick={() => setPage((p) => p + 1)} aria-label="Trang sau" className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40">
                <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {selected && (
        <VerifyDrawer
          key={`${selected.technicianId}-${selected.id}`}
          account={selected}
          onClose={() => setSelected(null)}
          onVerified={(masked) => {
            setSelected(null)
            show(`Đã xác thực tài khoản ${masked || selected.maskedAccount}`)
            reload()
          }}
          onReload={reload}
        />
      )}
      {node}
    </div>
  )
}

function Stat({ value, label, muted }: { value: string; label: string; muted?: boolean }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" title={muted ? "Chờ backend bổ sung API" : undefined}>
      <div className={`text-2xl font-bold ${muted ? "text-slate-300" : "text-slate-900"}`}>{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  )
}