/*"use client"

// components/admin/areas/missed-demand.tsx
// Tab "Nhu cầu bị bỏ lỡ": biểu đồ lượt thử đặt đơn ở khu vực chưa hỗ trợ + bảng chi tiết.
import { useMemo, useState } from "react"
import { Search } from "lucide-react"
import type { Area, MissedData, MissedRow } from "@/lib/admin/area-types"

export type MissedQuery = { range: string; city: string; from: string; to: string }

function Chart({ data }: { data: MissedData["series"] }) {
  const W = 640, H = 200, P = { l: 34, r: 14, t: 14, b: 26 }
  const max = Math.max(10, ...data.map((d) => d.tries))
  const top = Math.ceil(max / 20) * 20
  const x = (i: number) => P.l + (data.length === 1 ? 0 : (i * (W - P.l - P.r)) / (data.length - 1))
  const y = (v: number) => P.t + (1 - v / top) * (H - P.t - P.b)
  const line = (k: "tries" | "phones") => data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d[k]).toFixed(1)}`).join(" ")
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(top * f))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Biểu đồ lượt thử đặt đơn bị bỏ lỡ">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeDasharray="3 3" />
          <text x={P.l - 6} y={y(t) + 3} fontSize="10" textAnchor="end" fill="#94a3b8">{t}</text>
        </g>
      ))}
      <path d={`${line("tries")} L${x(data.length - 1)} ${y(0)} L${x(0)} ${y(0)} Z`} fill="#0f172a" opacity="0.05" />
      <path d={line("tries")} fill="none" stroke="#0f172a" strokeWidth="2" />
      <path d={line("phones")} fill="none" stroke="#f97316" strokeWidth="2" />
      {data.map((d, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(d.tries)} r="3" fill="#0f172a" />
          <circle cx={x(i)} cy={y(d.phones)} r="3" fill="#f97316" />
          {(data.length <= 8 || i % 2 === 0) && <text x={x(i)} y={H - 8} fontSize="10" textAnchor="middle" fill="#64748b">{d.label}</text>}
        </g>
      ))}
    </svg>
  )
}

export function MissedDemand({ data, query, cities, onQuery, areas, onEnable, onWaiting }: {
  data: MissedData; query: MissedQuery; cities: string[]; onQuery: (n: Partial<MissedQuery>) => void
  areas: Area[]; onEnable: (area: Area) => void; onWaiting: (area: Area) => void
}) {
  const [kw, setKw] = useState("")
  const rows = useMemo(() => data.rows.filter((r) => r.name.toLowerCase().includes(kw.toLowerCase())), [data.rows, kw])
  const findArea = (r: MissedRow) => areas.find((a) => a.code === r.code)
  const days = query.range === "30" ? "30 ngày" : query.range === "custom" ? "khoảng chọn" : "7 ngày"
  const rate = (r: MissedRow) => (r.tries ? (r.leftPhone / r.tries) * 100 : 0)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex overflow-hidden rounded-lg border border-line text-sm">
            {([["7", "7 ngày qua"], ["30", "30 ngày qua"], ["custom", "Tùy chọn"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => onQuery({ range: k })}
                className={`px-3 py-1.5 ${query.range === k ? "bg-cta font-semibold text-white" : "bg-white text-ink hover:bg-slate-50"}`}>{l}</button>
            ))}
          </div>
          {query.range === "custom" && (
            <>
              <input type="date" value={query.from} onChange={(e) => onQuery({ from: e.target.value })} className="h-9 rounded-lg border border-line px-2 text-sm" aria-label="Từ ngày" />
              <input type="date" value={query.to} onChange={(e) => onQuery({ to: e.target.value })} className="h-9 rounded-lg border border-line px-2 text-sm" aria-label="Đến ngày" />
            </>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">Thành phố
          <select value={query.city} onChange={(e) => onQuery({ city: e.target.value })} className="h-9 rounded-lg border border-line px-2 text-sm text-ink">
            <option value="">Tất cả</option>{cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
      </div>

      <section className="rounded-xl border border-line bg-white p-4">
        <h3 className="font-bold text-ink">Lượt thử đặt đơn ở khu vực chưa hỗ trợ ({days})</h3>
        <p className="mb-2 text-sm text-muted">Tổng cộng <b className="text-ink">{data.total}</b> lượt thử. <b className="text-orange-600">{data.leftPhone}</b> khách để lại số điện thoại</p>
        <div className="mb-1 flex gap-4 text-xs text-muted">
          <span className="flex items-center gap-1"><i className="size-2 rounded-sm bg-slate-900" /> Tổng lượt thử đặt</span>
          <span className="flex items-center gap-1"><i className="size-2 rounded-sm bg-orange-500" /> Khách để lại SĐT</span>
        </div>
        <Chart data={data.series} />
      </section>

      <section className="rounded-xl border border-line bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 p-4">
          <h3 className="font-bold text-ink">Chi tiết theo khu vực chưa hỗ trợ</h3>
          <div className="relative">
            <Search className="absolute left-3 top-2.5 size-4 text-muted" />
            <input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="Tìm phường, xã…" className="h-9 w-56 rounded-lg border border-line pl-9 text-sm outline-none focus:border-cta" />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-muted">
              <tr>{["Khu vực", "Lượt thử", "Khách để lại SĐT", "Tỷ lệ để lại", "Chưa thông báo", "KTV sẵn sàng", "Thao tác"].map((h) => <th key={h} className="px-4 py-2.5 text-left font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.length === 0 && <tr><td colSpan={7} className="py-8 text-center text-muted">Không có khu vực phù hợp.</td></tr>}
              {rows.map((r) => {
                const a = findArea(r)
                const pct = rate(r)
                return (
                  <tr key={r.code}>
                    <td className="px-4 py-3"><p className="font-semibold text-ink">{r.name}{r.top && <span className="ml-2 rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-600">Top 1</span>}</p><p className="text-xs text-muted">{r.city}</p></td>
                    <td className="px-4 py-3 font-semibold">{r.tries}</td>
                    <td className="px-4 py-3 font-semibold text-orange-600">{r.leftPhone}</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${pct >= 40 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{pct.toFixed(1)}%</span></td>
                    <td className="px-4 py-3 text-orange-600">{r.notNotified} khách</td>
                    <td className={`px-4 py-3 ${r.readyTech ? "text-emerald-600" : "text-red-500"}`}>{r.readyTech ? `✓ ${r.readyTech} KTV` : "✕ 0 KTV"}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button disabled={!a} onClick={() => a && onWaiting(a)} className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-slate-200 disabled:opacity-50">Xem khách chờ</button>
                        <button disabled={!a || a.enabled} onClick={() => a && onEnable(a)} className="rounded-lg bg-cta px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:bg-slate-100 disabled:text-slate-400">Bật khu vực</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line px-4 py-3 text-xs text-muted">Hiển thị {rows.length} trên {data.rows.length} khu vực chưa hỗ trợ</p>
      </section>
    </div>
  )
}*/