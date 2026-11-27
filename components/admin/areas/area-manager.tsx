"use client"

// components/admin/areas/area-manager.tsx
// Trang "Khu vực hoạt động": thẻ thống kê, 2 tab (Danh sách khu vực / Nhu cầu bị bỏ lỡ), bảng, bản đồ, các hộp thoại.
import { useEffect, useState, useTransition } from "react"
import { usePathname, useRouter } from "next/navigation"
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Download, Eye, Pencil, Plus, Search, TrendingUp } from "lucide-react"
import { AreaAddDialog } from "./area-add-dialog"
import { AreaDrawer } from "./area-drawer"
import { AreaMap } from "./area-map"
import { AreaToggleDialog } from "./area-toggle-dialog"
import { MissedDemand, type MissedQuery } from "./missed-demand"
import { dmy, hm, statusOf, type Area, type AreaList, type MissedData } from "@/lib/admin/area-types"
import type { Province } from "@/lib/api/administrative-read"
import { hasWarning } from "@/lib/admin/areas-read"

type Query = { q: string; city: string; status: string; warn: boolean; page: number; pageSize: number }

function pageList(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)
  const out: (number | "…")[] = [1]
  const s = Math.max(2, current - 1), e = Math.min(total - 1, current + 1)
  if (s > 2) out.push("…")
  for (let i = s; i <= e; i++) out.push(i)
  if (e < total - 1) out.push("…")
  out.push(total)
  return out
}

const field = "h-10 rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-cta focus:ring-2 focus:ring-cta/20"

export function AreaManager({ tab, list, provinces, missed, query, missedQuery }: {
  tab: "list" | "missed"; list: AreaList; provinces: Province[]; missed: MissedData; query: Query; missedQuery: MissedQuery
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()
  const [q, setQ] = useState(query.q)
  const [selected, setSelected] = useState<string | undefined>(list.items[0]?.code)
  const [drawer, setDrawer] = useState<Area | null>(null)
  const [toggle, setToggle] = useState<{ area: Area; mode: "enable" | "disable" } | null>(null)
  const [adding, setAdding] = useState(false)
  const [toast, setToast] = useState("")

  useEffect(() => setQ(query.q), [query.q])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(""), 4000)
    return () => clearTimeout(t)
  }, [toast])

  function go(next: Record<string, string | number | boolean | undefined>) {
    const sp = new URLSearchParams()
    const m = {
      tab, q: query.q, city: query.city, status: query.status, warn: query.warn, page: query.page,
      range: missedQuery.range, mcity: missedQuery.city, from: missedQuery.from, to: missedQuery.to, ...next,
    }
    if (m.tab === "missed") sp.set("tab", "missed")
    if (m.q) sp.set("q", String(m.q))
    if (m.city) sp.set("city", String(m.city))
    if (m.status) sp.set("status", String(m.status))
    if (m.warn) sp.set("warn", "1")
    if (Number(m.page) > 1) sp.set("page", String(m.page))
    if (m.range && m.range !== "7") sp.set("range", String(m.range))
    if (m.mcity) sp.set("mcity", String(m.mcity))
    if (m.from) sp.set("from", String(m.from))
    if (m.to) sp.set("to", String(m.to))
    const qs = sp.toString()
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname))
  }

  const done = (m: string) => { setToast(m); setToggle(null); setDrawer(null); setAdding(false); router.refresh() }

  const exportHref = (() => {
    const sp = new URLSearchParams()
    if (query.q) sp.set("q", query.q)
    if (query.city) sp.set("city", query.city)
    if (query.status) sp.set("status", query.status)
    if (query.warn) sp.set("warn", "1")
    return `/api/admin/areas/export?${sp}`
  })()

  // Tùy chọn thành phố: danh mục tỉnh/thành từ hệ thống + các thành phố đang có trong dữ liệu
  const cities = Array.from(new Set([...provinces.map((p) => p.name), ...list.items.map((a) => a.city), ...(query.city ? [query.city] : [])]))
  const st = list.stats
  const from = list.total === 0 ? 0 : (query.page - 1) * query.pageSize + 1
  const to = Math.min(query.page * query.pageSize, list.total)
  const pop = list.items.find((a) => a.code === selected)

  const cards = [
    { l: "Tổng khu vực", v: st.total, s: "Cập nhật hôm nay", c: "text-ink" },
    { l: "Đang bật", v: st.on, s: "Sẵn sàng nhận đơn", c: "text-emerald-600" },
    { l: "Đang tắt", v: st.off, s: "Tạm dừng phục vụ", c: "text-ink" },
    { l: "Bật nhưng chưa có KTV", v: st.noTech, s: "Cần tuyển KTV gấp", c: "text-orange-600", warn: true },
    { l: "Lượt đặt bỏ lỡ 7 ngày", v: st.missed7d, s: "", c: "text-orange-600", trend: true },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-ink">
            Khu vực hoạt động
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-muted">{st.total} phường/xã</span>
          </h1>
        </div>
        <div className="flex gap-2">
          <a href={exportHref} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-slate-50">
            <Download className="size-4" /> Xuất Excel
          </a>
          <button onClick={() => setAdding(true)} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cta px-4 text-sm font-semibold text-white hover:opacity-90">
            <Plus className="size-4" /> Thêm khu vực
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {cards.map((c) => (
          <div key={c.l} className="rounded-xl border border-line bg-white p-3">
            <p className="flex items-center justify-between text-xs text-muted">
              {c.l} {c.warn && <AlertTriangle className="size-3.5 text-orange-500" />}{c.trend && <TrendingUp className="size-3.5 text-orange-500" />}
            </p>
            <p className={`text-3xl font-bold ${c.c}`}>{c.v}</p>
            {c.s && <p className={`text-xs ${c.warn ? "text-orange-600" : "text-muted"}`}>{c.s}</p>}
          </div>
        ))}
      </div>

      <nav className="flex gap-5 border-b border-line text-sm">
        <button onClick={() => go({ tab: "list" })} className={`-mb-px border-b-2 pb-2 font-semibold ${tab === "list" ? "border-cta text-cta" : "border-transparent text-muted"}`}>
          Danh sách khu vực <span className="ml-1 rounded bg-slate-100 px-1.5 text-xs">{st.total}</span>
        </button>
        <button onClick={() => go({ tab: "missed" })} className={`-mb-px border-b-2 pb-2 font-semibold ${tab === "missed" ? "border-cta text-cta" : "border-transparent text-muted"}`}>
          Nhu cầu bị bỏ lỡ <span className="ml-1 rounded bg-red-100 px-1.5 text-xs text-red-600">{st.missed7d} lượt</span>
        </button>
      </nav>

      <div className={pending ? "opacity-60 transition" : "transition"}>
        {tab === "missed" ? (
          <MissedDemand
            data={missed} query={missedQuery} cities={cities}
            onQuery={(n) => go({ range: n.range ?? missedQuery.range, mcity: n.city ?? missedQuery.city, from: n.from ?? missedQuery.from, to: n.to ?? missedQuery.to })}
            areas={list.items.length ? list.items : []}
            onEnable={(a) => setToggle({ area: a, mode: "enable" })}
            onWaiting={(a) => setDrawer(a)}
          />
        ) : (
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <section className="rounded-xl border border-line bg-white">
              <form onSubmit={(e) => { e.preventDefault(); go({ q: q.trim(), page: 1 }) }} className="space-y-2 p-3">
                <div className="relative">
                  <Search className="absolute left-3 top-3 size-4 text-muted" />
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên phường/xã, tỉnh/thành…" className={`${field} w-full pl-9`} />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <select value={query.city} onChange={(e) => go({ city: e.target.value, page: 1 })} className={field} aria-label="Tỉnh/Thành phố">
                    <option value="">Tất cả thành phố</option>{cities.map((c) => <option key={c}>{c}</option>)}
                  </select>
                  <select value={query.status} onChange={(e) => go({ status: e.target.value, page: 1 })} className={field} aria-label="Trạng thái">
                    <option value="">Trạng thái: Tất cả</option>
                    <option value="on">Đang bật</option><option value="no_tech">Bật nhưng chưa có KTV</option>
                    <option value="off">Đang tắt</option><option value="scheduled">Tắt có hẹn giờ</option>
                  </select>
                  <select value={query.warn ? "1" : ""} onChange={(e) => go({ warn: e.target.value === "1", page: 1 })} className={field} aria-label="Cảnh báo">
                    <option value="">Cảnh báo: Tất cả</option><option value="1">Có cảnh báo ({list.warningCount})</option>
                  </select>
                </div>
              </form>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase text-muted">
                    <tr>
                      <th className="px-3 py-2 text-left">Khu vực</th><th className="px-2 text-center">KTV đ.ký</th><th className="px-2 text-center">Sẵn sàng</th>
                      <th className="px-2 text-center">Khách chờ</th><th className="px-2 text-center">Đơn 30n</th><th className="px-2 text-left">Trạng thái</th><th className="px-2 text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {list.items.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-muted">Không tìm thấy khu vực phù hợp.</td></tr>}
                    {list.items.map((a) => {
                      const s = statusOf(a)
                      return (
                        <tr key={a.code} onClick={() => setSelected(a.code)}
                          className={`cursor-pointer ${selected === a.code ? "border-l-2 border-l-cta bg-orange-50/50" : ""} ${s === "off" ? "text-muted" : ""}`}>
                          <td className="px-3 py-2.5">
                            <p className={`font-semibold ${selected === a.code ? "text-cta" : s === "off" ? "text-muted" : "text-ink"}`}>{a.name}</p>
                            <p className="text-xs text-muted">{a.city}</p>
                          </td>
                          <td className="px-2 text-center">{a.registered}</td>
                          <td className={`px-2 text-center font-semibold ${a.ready ? "text-emerald-600" : "text-red-500"}`}>{a.ready}</td>
                          <td className={`px-2 text-center ${a.waiting ? "font-semibold text-red-500" : ""}`}>{a.waiting ? `${a.waiting} chờ` : "-"}</td>
                          <td className="px-2 text-center">{a.orders30d || "-"}</td>
                          <td className="px-2" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center gap-2">
                              <button role="switch" aria-checked={a.enabled} aria-label={`Bật/tắt ${a.name}`}
                                onClick={() => setToggle({ area: a, mode: a.enabled ? "disable" : "enable" })}
                                className={`relative h-5 w-9 shrink-0 rounded-full transition ${a.enabled ? "bg-emerald-500" : "bg-slate-300"}`}>
                                <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition ${a.enabled ? "left-[18px]" : "left-0.5"}`} />
                              </button>
                              <span className="text-xs">{a.enabled ? "Bật" : "Tắt"}</span>
                              {s === "no_tech" && <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-600">Chưa có KTV</span>}
                              {!a.enabled && a.reenableAt && <span className="text-[10px] text-muted">Hẹn {dmy(a.reenableAt).slice(0, 5)} {hm(a.reenableAt)}</span>}
                              {hasWarning(a) && s === "on" && <AlertTriangle className="size-3.5 text-orange-500" aria-label="Sắp thiếu KTV" />}
                            </div>
                          </td>
                          <td className="px-2" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-center gap-2 text-muted">
                              <button aria-label="Xem chi tiết" onClick={() => setDrawer(a)} className="hover:text-ink"><Eye className="size-4" /></button>
                              <button aria-label="Chỉnh sửa" onClick={() => setDrawer(a)} className="hover:text-cta"><Pencil className="size-4" /></button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3 py-2.5 text-xs text-muted">
                <span>Hiển thị {from} – {to} / {list.total} khu vực</span>
                <div className="flex items-center gap-1">
                  <button disabled={query.page <= 1} onClick={() => go({ page: query.page - 1 })} aria-label="Trang trước" className="grid size-7 place-items-center rounded-md border border-line disabled:opacity-40"><ChevronLeft className="size-4" /></button>
                  {pageList(query.page, list.totalPages).map((p, i) => p === "…"
                    ? <span key={`d${i}`} className="px-1">…</span>
                    : <button key={p} onClick={() => go({ page: p })} className={`size-7 rounded-md text-xs font-semibold ${p === query.page ? "bg-cta text-white" : "border border-line"}`}>{p}</button>)}
                  <button disabled={query.page >= list.totalPages} onClick={() => go({ page: query.page + 1 })} aria-label="Trang sau" className="grid size-7 place-items-center rounded-md border border-line disabled:opacity-40"><ChevronRight className="size-4" /></button>
                </div>
              </div>
            </section>

            <section className="relative min-h-[420px] overflow-hidden rounded-xl border border-line bg-white">
              <AreaMap areas={list.items} selected={selected} onSelect={setSelected} />
              {pop && (
                <div className="absolute left-3 top-3 w-60 rounded-xl border border-line bg-white p-3 text-sm shadow-lg">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-ink">{pop.name}</p>
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${pop.enabled ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>{pop.enabled ? "ĐANG BẬT" : "ĐANG TẮT"}</span>
                  </div>
                  <p className="mb-2 text-xs text-muted">{pop.city}</p>
                  <dl className="space-y-0.5 text-xs">
                    <div className="flex justify-between"><dt className="text-muted">KTV đăng ký:</dt><dd className="font-semibold">{pop.registered} KTV</dd></div>
                    <div className="flex justify-between"><dt className="text-muted">Đang sẵn sàng:</dt><dd className="font-semibold text-emerald-600">{pop.ready} KTV</dd></div>
                    <div className="flex justify-between"><dt className="text-muted">Đơn tháng này:</dt><dd className="font-semibold">{pop.orders30d} đơn</dd></div>
                  </dl>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="flex items-center gap-1 text-xs"><CheckCircle2 className={`size-3.5 ${pop.enabled ? "text-emerald-600" : "text-slate-400"}`} />{pop.enabled ? "Đang bật" : "Đang tắt"}</span>
                    <button onClick={() => setDrawer(pop)} className="text-xs font-semibold text-cta hover:underline">Xem chi tiết →</button>
                  </div>
                </div>
              )}
              <div className="absolute bottom-2 left-2 right-2 flex flex-wrap gap-x-3 gap-y-1 rounded-lg bg-white/90 px-3 py-1.5 text-[11px] text-muted">
                <span><i className="mr-1 inline-block size-2 rounded-full bg-emerald-500" />Đang bật (Xanh)</span>
                <span><i className="mr-1 inline-block size-2 rounded-full bg-slate-400" />Đang tắt (Xám)</span>
                <span><i className="mr-1 inline-block size-2 rounded-full bg-orange-500" />Bật chưa có KTV</span>
              </div>
            </section>
          </div>
        )}
      </div>

      {drawer && (
        <AreaDrawer key={drawer.code} area={drawer} onClose={() => setDrawer(null)}
          onToggle={(mode) => setToggle({ area: drawer, mode })} onSaved={done} />
      )}
      {toggle && <AreaToggleDialog area={toggle.area} mode={toggle.mode} onClose={() => setToggle(null)} onDone={done} />}
      {adding && <AreaAddDialog provinces={provinces} onClose={() => setAdding(false)} onDone={done} />}
      {toast && (
        <div role="status" className="fixed right-5 top-5 z-[60] rounded-xl border border-emerald-200 bg-white px-4 py-3 text-sm shadow-lg">
          <p className="font-semibold text-emerald-700">Thành công</p><p className="text-ink">{toast}</p>
        </div>
      )}
    </div>
  )
}