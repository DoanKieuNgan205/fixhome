"use client"

import { useEffect, useState } from "react"
import {
  getTechnicianDebtDetail,
  getTechniciansDebt,
  type TechnicianDebtDetail,
  type TechnicianDebtSummary,
} from "@/lib/api/admin-technician-debt"

const FIRST_PAGE = 1 // đổi thành 0 nếu backend đánh số trang từ 0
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
      .then((data) => { if (!cancelled) { setRows(data); setError("") } })
      .catch((e: Error) => { if (!cancelled) setError(e.message) })
    return () => { cancelled = true }
  }, [idKey])

  if (error) return <p className="text-sm text-red-600">{error}</p>
  if (!rows) return <div className="h-40 animate-pulse rounded-2xl bg-field" />

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full text-sm">
          <thead className="text-left text-muted">
            <tr><th className="p-3">Kỹ thuật viên</th><th className="p-3">Số đơn còn nợ</th><th className="p-3">Còn nợ</th><th className="p-3" /></tr>
          </thead>
          <tbody>
            {technicians.map((t) => {
              const debt = rows.find((r) => r.technicianId === t.id)
              return (
                <tr key={t.id} className="border-t border-line">
                  <td className="p-3 font-semibold text-ink">{t.name} <span className="text-muted">#{t.id}</span></td>
                  <td className="p-3">{debt?.outstandingOrders ?? 0}</td>
                  <td className="p-3">{money(debt?.outstandingAmount ?? 0)}</td>
                  <td className="p-3 text-right">
                    <button onClick={() => setSelected(t)} className="font-semibold text-cta hover:underline">Chi tiết</button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {selected && <DebtDetail key={selected.id} technician={selected} />}
    </div>
  )
}

function DebtDetail({ technician }: { technician: Technician }) {
  const [page, setPage] = useState(FIRST_PAGE)
  const [result, setResult] = useState<{ page: number; data?: TechnicianDebtDetail; error?: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    getTechnicianDebtDetail(technician.id, page, PAGE_SIZE)
      .then((data) => { if (!cancelled) setResult({ page, data }) })
      .catch((e: Error) => { if (!cancelled) setResult({ page, error: e.message }) })
    return () => { cancelled = true }
  }, [technician.id, page])

  if (!result || result.page !== page) return <div className="h-40 animate-pulse rounded-2xl bg-field" />
  if (!result.data) return <p className="text-sm text-red-600">{result.error}</p>

  const { summary, orders } = result.data
  const totalPages = Math.max(1, Math.ceil(orders.totalItems / PAGE_SIZE))
  const current = page - FIRST_PAGE + 1

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-white p-4">
      <h3 className="font-bold text-ink">{technician.name}: còn nợ {money(summary.outstandingAmount)}</h3>
      {orders.items.length === 0 ? (
        <p className="text-sm text-muted">Không có đơn nào.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-muted">
              <tr><th className="p-2">Đơn</th><th className="p-2">Phí</th><th className="p-2">Đã thu</th><th className="p-2">Còn nợ</th><th className="p-2">Ngày tính phí</th></tr>
            </thead>
            <tbody>
              {orders.items.map((o) => (
                <tr key={o.orderId} className="border-t border-line">
                  <td className="p-2">#{o.orderId}</td>
                  <td className="p-2">{money(o.feeAmount)}</td>
                  <td className="p-2">{money(o.collectedAmount)}</td>
                  <td className="p-2">{money(o.outstandingAmount)}</td>
                  <td className="p-2">{o.assessedAt ? date(o.assessedAt) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex items-center justify-end gap-3 text-sm">
        <button disabled={current <= 1} onClick={() => setPage(page - 1)} className="disabled:opacity-40">Trước</button>
        <span>{current}/{totalPages}</span>
        <button disabled={current >= totalPages} onClick={() => setPage(page + 1)} className="disabled:opacity-40">Sau</button>
      </div>
    </section>
  )
}