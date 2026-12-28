"use client"

import { useEffect, useState } from "react"
import { Plus_Jakarta_Sans } from "next/font/google"
import { Banknote, ClipboardList, Users } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { initials } from "@/lib/admin/customer-utils"
import {
  getTechnicianDebtDetail, getTechniciansDebt,
  type TechnicianDebtDetail, type TechnicianDebtSummary,
} from "@/lib/api/admin-technician-debt"

const font = Plus_Jakarta_Sans({ subsets: ["latin", "vietnamese"] })
const FIRST_PAGE = 1
const PAGE_SIZE = 10

const money = (n: number) => `${n.toLocaleString("vi-VN")} đ`
const date = (s: string) => new Date(s).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })

type Technician = { id: number; name: string }

export function DebtTable({ technicians }: { technicians: Technician[] }) {
  const [rows, setRows] = useState<TechnicianDebtSummary[] | null>(null)
  const [error, setError] = useState("")
  const [selected, setSelected] = useState<Technician | null>(null)
  const idKey = technicians.map((t) => t.id).join(",")

  useEffect(() => {
    let cancelled = false
    getTechniciansDebt(idKey ? idKey.split(",").map(Number) : [])
      .then((data) => { if (!cancelled) setRows(data) })
      .catch((e: Error) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [idKey])

  if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>
  if (!rows) return <div className="h-64 animate-pulse rounded-2xl bg-field" />

  const cards = [
    { label: "Tổng còn nợ", value: money(rows.reduce((n, r) => n + r.outstandingAmount, 0)), icon: Banknote, tone: "bg-orange-50 text-cta" },
    { label: "KTV đang nợ", value: rows.filter((r) => r.outstandingAmount > 0).length, icon: Users, tone: "bg-blue-50 text-blue-600" },
    { label: "Đơn còn nợ", value: rows.reduce((n, r) => n + r.outstandingOrders, 0), icon: ClipboardList, tone: "bg-emerald-50 text-emerald-600" },
  ]

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <div key={c.label} className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
            <span className={`flex size-11 items-center justify-center rounded-xl ${c.tone}`}><c.icon className="size-5" /></span>
            <div>
              <div className="text-xs text-muted">{c.label} (trang này)</div>
              <div className="text-2xl font-bold text-ink">{c.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-sm">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-field/60 text-[11px] font-semibold uppercase text-muted">
            <tr>
              <th className="px-5 py-3">Kỹ thuật viên</th>
              <th className="px-4 py-3">Đơn còn nợ</th>
              <th className="px-4 py-3">Số tiền còn nợ</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-5 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {technicians.length === 0 && (
              <tr><td colSpan={5} className="h-28 text-center text-muted">Không tìm thấy kỹ thuật viên</td></tr>
            )}
            {technicians.map((t) => {
              const debt = rows.find((r) => r.technicianId === t.id)
              const amount = debt?.outstandingAmount ?? 0
              return (
                <tr key={t.id} className="hover:bg-field/40">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 items-center justify-center rounded-full bg-orange-50 text-xs font-bold text-orange-600">{initials(t.name)}</span>
                      <div>
                        <div className="font-semibold text-ink">{t.name}</div>
                        <div className="text-[11px] text-muted">KTV #{t.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-body">{debt?.outstandingOrders ?? 0}</td>
                  <td className={`px-4 py-3 font-semibold ${amount > 0 ? "text-red-600" : "text-ink"}`}>{money(amount)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${amount > 0 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-600"}`}>
                      {amount > 0 ? "Đang nợ" : "Không nợ"}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right">
                    <button onClick={() => setSelected(t)} className="h-8 rounded-lg border border-line px-3 text-xs font-semibold text-ink hover:border-cta hover:text-cta">Chi tiết</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={!!selected} onOpenChange={(open) => { if (!open) setSelected(null) }}>
        {selected && (
          <DialogContent className={`${font.className} max-h-[85dvh] overflow-y-auto sm:max-w-2xl`}>
            <DialogHeader><DialogTitle>Công nợ của {selected.name}</DialogTitle></DialogHeader>
            <DebtDetail key={selected.id} id={selected.id} />
          </DialogContent>
        )}
      </Dialog>
    </div>
  )
}

function DebtDetail({ id }: { id: number }) {
  const [page, setPage] = useState(FIRST_PAGE)
  const [result, setResult] = useState<{ page: number; data?: TechnicianDebtDetail; error?: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    getTechnicianDebtDetail(id, page, PAGE_SIZE)
      .then((data) => { if (!cancelled) setResult({ page, data }) })
      .catch((e: Error) => { if (!cancelled) setResult({ page, error: e.message }) })
    return () => { cancelled = true }
  }, [id, page])

  if (!result || result.page !== page) return <div className="h-32 animate-pulse rounded-xl bg-field" />
  if (!result.data) return <p className="text-sm text-red-600">{result.error}</p>

  const { summary, orders } = result.data
  const totalPages = Math.max(1, Math.ceil(orders.totalItems / PAGE_SIZE))
  const current = page - FIRST_PAGE + 1

  return (
    <div className="space-y-3 text-sm">
      <div className="rounded-xl bg-orange-50 p-4">
        <div className="text-xs text-muted">Còn nợ</div>
        <div className="text-2xl font-bold text-cta">{money(summary.outstandingAmount)}</div>
      </div>
      {orders.items.length === 0 ? (
        <p className="py-6 text-center text-muted">Không có đơn còn nợ.</p>
      ) : (
        <ul className="divide-y divide-line">
          {orders.items.map((o) => (
            <li key={o.orderId} className="flex items-center justify-between gap-3 py-3">
              <div>
                <div className="font-semibold text-ink">Đơn #{o.orderId}</div>
                <div className="text-xs text-muted">
                  {o.assessedAt ? date(o.assessedAt) : "—"} · Phí {money(o.feeAmount)} · Đã thu {money(o.collectedAmount)}
                </div>
              </div>
              <div className="font-bold text-ink">{money(o.outstandingAmount)}</div>
            </li>
          ))}
        </ul>
      )}
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-3">
          <button disabled={current <= 1} onClick={() => setPage(page - 1)} className="disabled:opacity-40">Trước</button>
          <span>{current}/{totalPages}</span>
          <button disabled={current >= totalPages} onClick={() => setPage(page + 1)} className="disabled:opacity-40">Sau</button>
        </div>
      )}
    </div>
  )
}