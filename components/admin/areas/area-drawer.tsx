"use client"

// components/admin/areas/area-drawer.tsx
// Ngăn chi tiết khu vực: thông tin phường/xã và bật/tắt nhận đơn mới.
import { X } from "lucide-react"
import { AreaMap } from "./area-map"
import { dmy, hm, statusOf, type Area } from "@/lib/admin/area-types"

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${on ? "bg-emerald-500" : "bg-slate-300"}`}>
      <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  )
}

export function AreaDrawer({ area, onClose, onToggle }: {
  area: Area
  onClose: () => void
  onToggle: (mode: "enable" | "disable") => void
  onSaved?: (m: string) => void // không còn dùng (backend chưa có API lưu cài đặt)
}) {
  const off = statusOf(area) === "off"

  const rows: [string, string][] = [
    ["Mã phường/xã", area.code],
    ["Tên khu vực", area.name],
    ["Tỉnh/Thành phố", area.city],
    ...(area.provinceCode ? ([["Mã tỉnh/thành", area.provinceCode]] as [string, string][]) : []),
  ]

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40" onClick={onClose}>
      <aside onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-lg flex-col bg-white shadow-xl">
        <header className="flex items-center gap-3 border-b border-line px-5 py-3">
          <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${off ? "bg-slate-200 text-slate-600" : "bg-emerald-100 text-emerald-700"}`}>
            {off ? "ĐANG TẮT" : "ĐANG BẬT"}
          </span>
          <h2 className="flex-1 truncate font-bold text-ink">{area.name} <span className="text-xs font-normal text-muted">• {area.city}</span></h2>
          <button onClick={onClose} aria-label="Đóng" className="rounded-md p-1 text-muted hover:bg-slate-100"><X className="size-4" /></button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="relative h-36 overflow-hidden rounded-lg border border-line">
            <AreaMap areas={[area]} selected={area.code} onSelect={() => {}} />
          </div>

          <dl className="divide-y divide-line rounded-lg border border-line text-sm">
            {rows.map(([l, v]) => (
              <div key={l} className="flex justify-between gap-4 px-4 py-2.5">
                <dt className="text-muted">{l}</dt>
                <dd className="text-right font-semibold text-ink">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="flex items-start justify-between gap-3 rounded-lg bg-slate-50 p-3">
            <div>
              <p className="text-sm font-semibold text-ink">{off ? "Khu vực chưa tiếp nhận đơn mới" : "Khu vực đang tiếp nhận đơn"}</p>
              <p className="text-xs text-muted">Bật/tắt chỉ ảnh hưởng việc nhận đơn mới tại khu vực, không thay đổi dữ liệu địa chỉ.</p>
            </div>
            <Switch on={area.enabled} label="Bật/tắt khu vực" onChange={(v) => onToggle(v ? "enable" : "disable")} />
          </div>

          {off && area.offReason && (
            <p className="text-xs text-muted">
              Lý do tắt gần nhất: {area.offReason}{area.reenableAt ? ` • Tự bật lại ${hm(area.reenableAt)} ${dmy(area.reenableAt)}` : ""}
            </p>
          )}
        </div>

        <footer className="flex justify-end gap-2 border-t border-line p-4">
          <button onClick={onClose} className="h-10 rounded-lg bg-slate-100 px-5 text-sm font-semibold text-ink hover:bg-slate-200">Đóng</button>
          <button onClick={() => onToggle(area.enabled ? "disable" : "enable")}
            className={`h-10 rounded-lg px-5 text-sm font-semibold text-white hover:opacity-90 ${area.enabled ? "bg-red-600" : "bg-emerald-600"}`}>
            {area.enabled ? "Tắt khu vực" : "Bật khu vực"}
          </button>
        </footer>
      </aside>
    </div>
  )
}