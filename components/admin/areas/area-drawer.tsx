"use client"

// components/admin/areas/area-drawer.tsx
// Ngăn chi tiết khu vực: tab Cài đặt / Khách đang chờ / KTV trong khu vực.
import { useState, useTransition } from "react"
import { X } from "lucide-react"
import { AreaMap } from "./area-map"
import { saveAreaSettings } from "@/app/(admin)/admin/areas/actions"
import { dmy, hm, statusOf, type Area, type AutoEnable } from "@/lib/admin/area-types"

type Tab = "settings" | "waiting" | "techs"
const field = "h-9 w-16 rounded-lg border border-line bg-white text-center text-sm text-ink outline-none focus:border-cta focus:ring-2 focus:ring-cta/20"

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-cta" : "bg-slate-300"}`}>
      <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  )
}

export function AreaDrawer({ area, onClose, onToggle, onSaved }: {
  area: Area; onClose: () => void; onToggle: (mode: "enable" | "disable") => void; onSaved: (m: string) => void
}) {
  const [tab, setTab] = useState<Tab>("settings")
  const [pending, start] = useTransition()
  const [msg, setMsg] = useState(area.offMessage)
  const [phone, setPhone] = useState(area.collectPhone)
  const [auto, setAuto] = useState<AutoEnable>(area.autoEnable)
  const [error, setError] = useState("")
  const st = statusOf(area)

  const setNum = (k: keyof AutoEnable) => (e: React.ChangeEvent<HTMLInputElement>) => setAuto({ ...auto, [k]: Number(e.target.value) })

  function save() {
    if (!msg.trim()) return setError("Thông báo cho khách không được để trống.")
    setError("")
    start(async () => {
      const r = await saveAreaSettings({ code: area.code, offMessage: msg, collectPhone: phone, autoEnable: auto })
      r.ok ? onSaved(r.message) : setError(r.error)
    })
  }

  const TABS: [Tab, string][] = [["settings", "Cài đặt"], ["waiting", `Khách đang chờ`], ["techs", "KTV trong khu vực"]]

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-lg flex-col bg-white shadow-xl">
        <header className="flex items-center gap-3 border-b border-line px-5 py-3">
          <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${st === "off" ? "bg-slate-200 text-slate-600" : "bg-emerald-100 text-emerald-700"}`}>
            {st === "off" ? "ĐANG TẮT" : "ĐANG BẬT"}
          </span>
          <h2 className="flex-1 truncate font-bold text-ink">{area.name} <span className="text-xs font-normal text-muted">• {area.city}</span></h2>
          <span className="hidden text-xs text-muted sm:inline">
            {st === "off" ? "Khu vực chưa tiếp nhận cuốc mới" : "Khu vực đang tiếp nhận đơn"}
          </span>
          <Switch on={area.enabled} label="Bật/tắt khu vực" onChange={(v) => onToggle(v ? "enable" : "disable")} />
          <button onClick={onClose} aria-label="Đóng" className="rounded-md p-1 text-muted hover:bg-slate-100"><X className="size-4" /></button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="relative h-36 overflow-hidden rounded-lg border border-line">
            <AreaMap areas={[area]} selected={area.code} onSelect={() => {}} />
            <span className="absolute bottom-2 right-2 rounded bg-white/90 px-2 py-0.5 text-[11px] text-muted">Ranh giới: {area.areaKm2.toFixed(2)} km²</span>
          </div>

          <div className="grid grid-cols-4 gap-2 text-center">
            {[["KTV đăng ký", area.registered, "text-ink"], ["KTV sẵn sàng", area.ready, "text-emerald-600"],
              ["Khách đang chờ", area.waiting, "text-orange-600"], ["Lượt thử 7 ngày", area.views7d, "text-ink"]].map(([l, v, c]) => (
              <div key={l as string} className="rounded-lg border border-line p-2">
                <p className="text-[11px] text-muted">{l}</p>
                <p className={`text-xl font-bold ${c}`}>{v}</p>
              </div>
            ))}
          </div>

          <nav className="flex gap-5 border-b border-line text-sm">
            {TABS.map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)}
                className={`-mb-px border-b-2 pb-2 font-semibold ${tab === k ? "border-cta text-cta" : "border-transparent text-muted"}`}>
                {l}{k === "waiting" && <span className="ml-1 rounded-full bg-orange-100 px-1.5 text-[11px] text-orange-600">{area.waiting}</span>}
                {k === "techs" && <span className="ml-1 rounded-full bg-slate-100 px-1.5 text-[11px] text-muted">{area.registered}</span>}
              </button>
            ))}
          </nav>

          {tab === "settings" && (
            <div className="space-y-4">
              <div>
                <div className="mb-1 flex justify-between text-sm font-semibold text-ink">
                  <span>Thông báo cho khách khi khu vực tắt</span><span className="text-xs font-normal text-muted">Hiển thị tức thì trên App</span>
                </div>
                <textarea value={msg} onChange={(e) => setMsg(e.target.value)} rows={3}
                  className="w-full rounded-lg border border-line px-3 py-2 text-sm text-ink outline-none focus:border-cta focus:ring-2 focus:ring-cta/20" />
              </div>

              <div className="flex items-start justify-between gap-3 rounded-lg bg-slate-50 p-3">
                <div>
                  <p className="text-sm font-semibold text-ink">Cho khách để lại SĐT để báo khi mở dịch vụ</p>
                  <p className="text-xs text-muted">Thu thập số điện thoại khách có nhu cầu sửa chữa tại chỗ để gửi SMS thông báo khi mở trạm.</p>
                </div>
                <Switch on={phone} onChange={setPhone} label="Cho khách để lại SĐT" />
              </div>

              <div className="rounded-lg bg-slate-50 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">Tự động bật khu vực</p>
                    <p className="text-xs text-muted">Tối ưu hóa luồng tiếp nhận cuốc khi có thợ sẵn sàng thu hút tiếp nhận.</p>
                  </div>
                  <Switch on={auto.enabled} onChange={(v) => setAuto({ ...auto, enabled: v })} label="Tự động bật khu vực" />
                </div>
                {auto.enabled && (
                  <div className="mt-3 space-y-2 rounded-lg bg-white p-3 text-sm text-ink">
                    <div className="flex flex-wrap items-center gap-2">
                      Tự bật khi có từ <input type="number" min={1} value={auto.minTech} onChange={setNum("minTech")} className={field} />
                      KTV sẵn sàng liên tục trong <input type="number" min={1} value={auto.hours} onChange={setNum("hours")} className={field} /> giờ
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      Cảnh báo khi KTV sẵn sàng dưới <input type="number" min={0} value={auto.alertBelow} onChange={setNum("alertBelow")} className={field} /> KTV
                    </div>
                    <p className="rounded bg-slate-50 p-2 text-xs text-muted">
                      Lưu ý: Tự động bật không áp dụng khi khu vực đang trong chế độ tạm tắt có hẹn giờ hoặc cưỡng bức từ ban vận hành.
                    </p>
                  </div>
                )}
              </div>
              {area.offReason && !area.enabled && (
                <p className="text-xs text-muted">Lý do tắt gần nhất: {area.offReason}{area.reenableAt ? ` • Tự bật lại ${hm(area.reenableAt)} ${dmy(area.reenableAt)}` : ""}</p>
              )}
              {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
            </div>
          )}

          {tab === "waiting" && (
            area.customers.length === 0
              ? <p className="py-8 text-center text-sm text-muted">Chưa có khách nào đang chờ.</p>
              : <ul className="divide-y divide-line text-sm">
                  {area.customers.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div><p className="font-semibold text-ink">{c.name}</p><p className="text-xs text-muted">{c.phone} • {c.service}</p></div>
                      <div className="text-right text-xs text-muted">{hm(c.at)} {dmy(c.at)}
                        <p className={c.notified ? "text-emerald-600" : "text-orange-600"}>{c.notified ? "Đã thông báo" : "Chưa thông báo"}</p></div>
                    </li>
                  ))}
                </ul>
          )}

          {tab === "techs" && (
            area.techs.length === 0
              ? <p className="py-8 text-center text-sm text-muted">Chưa có KTV đăng ký tại khu vực này.</p>
              : <ul className="divide-y divide-line text-sm">
                  {area.techs.map((t) => (
                    <li key={t.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div><p className="font-semibold text-ink">{t.name}</p><p className="text-xs text-muted">{t.phone} • {t.orders30d} đơn/30 ngày</p></div>
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${t.state === "ready" ? "bg-emerald-50 text-emerald-700" : t.state === "busy" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"}`}>
                        {t.state === "ready" ? "Sẵn sàng" : t.state === "busy" ? "Đang bận" : "Ngoại tuyến"}
                      </span>
                    </li>
                  ))}
                </ul>
          )}
        </div>

        <footer className="flex justify-end gap-2 border-t border-line p-4">
          <button onClick={onClose} className="h-10 rounded-lg bg-slate-100 px-5 text-sm font-semibold text-ink hover:bg-slate-200">Đóng</button>
          {tab === "settings" && (
            <button onClick={save} disabled={pending} className="h-10 rounded-lg bg-cta px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">
              {pending ? "Đang lưu…" : "Lưu thay đổi"}
            </button>
          )}
        </footer>
      </aside>
    </div>
  )
}