"use client"

// components/admin/areas/area-toggle-dialog.tsx
// Hộp thoại "Bật khu vực" và "Tắt khu vực" (kèm khung Modal dùng chung).
import { useState, useTransition, type ReactNode } from "react"
import { Calendar, MessageSquare, Power, PowerOff, X } from "lucide-react"
import { disableArea, enableArea } from "@/app/(admin)/admin/areas/actions"
import type { Area } from "@/lib/admin/area-types"

export function Modal({ title, sub, icon, tone, onClose, children, footer, wide }: {
  title: string; sub?: string; icon: ReactNode; tone: "cta" | "danger"; onClose: () => void
  children: ReactNode; footer: ReactNode; wide?: boolean
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4" onClick={onClose}>
      <div
        role="dialog" aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-2xl bg-white shadow-xl ${wide ? "max-w-xl" : "max-w-lg"}`}
      >
        <div className="flex items-start gap-3 p-5 pb-3">
          <span className={`grid size-10 shrink-0 place-items-center rounded-full ${tone === "danger" ? "bg-red-50 text-red-600" : "bg-cta/10 text-cta"}`}>{icon}</span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-ink">{title}</h2>
            {sub && <p className="text-xs text-muted">{sub}</p>}
          </div>
          <button onClick={onClose} aria-label="Đóng" className="rounded-md p-1 text-muted hover:bg-slate-100"><X className="size-4" /></button>
        </div>
        <div className="space-y-4 px-5 pb-4">{children}</div>
        <div className="flex justify-end gap-2 border-t border-line p-4">{footer}</div>
      </div>
    </div>
  )
}

const input = "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-cta focus:ring-2 focus:ring-cta/20"
const btnGhost = "h-10 rounded-lg bg-slate-100 px-5 text-sm font-semibold text-ink hover:bg-slate-200"

type Props = { area: Area; mode: "enable" | "disable"; onClose: () => void; onDone: (message: string) => void }

export function AreaToggleDialog({ area, mode, onClose, onDone }: Props) {
  return mode === "enable"
    ? <EnableDialog area={area} onClose={onClose} onDone={onDone} />
    : <DisableDialog area={area} onClose={onClose} onDone={onDone} />
}

function EnableDialog({ area, onClose, onDone }: Omit<Props, "mode">) {
  const [pending, start] = useTransition()
  const [notify, setNotify] = useState(area.waiting > 0)
  const [channel, setChannel] = useState<"sms" | "zns" | "app">("app")
  const [reason, setReason] = useState("")
  const [error, setError] = useState("")
  const pendingCustomers = area.customers.filter((c) => !c.notified).length || (area.waiting > 0 ? area.waiting : 0)

  function submit() {
    if (!reason.trim()) return setError("Vui lòng nhập lý do bật khu vực.")
    setError("")
    start(async () => {
      const r = await enableArea({ code: area.code, reason, notify, channel })
      r.ok ? onDone(r.message) : setError(r.error)
    })
  }

  return (
    <Modal
      title={`Bật khu vực “${area.name}”?`} sub="Xác nhận đưa địa bàn vào vận hành điều phối đơn sửa chữa"
      icon={<Power className="size-5" />} tone="cta" onClose={onClose}
      footer={<>
        <button onClick={onClose} className={btnGhost}>Hủy</button>
        <button onClick={submit} disabled={pending} className="h-10 rounded-lg bg-cta px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60">
          {pending ? "Đang xử lý…" : "Xác nhận bật khu vực"}
        </button>
      </>}
    >
      <div className={`rounded-lg p-3 text-sm ${area.ready > 0 ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
        {area.ready > 0
          ? <>Khu vực hiện có <b>{area.registered} KTV đăng ký</b>, trong đó <b>{area.ready} KTV đang sẵn sàng</b> nhận việc.</>
          : <>Khu vực hiện <b>chưa có KTV sẵn sàng</b>. Đơn đặt tại đây có thể chưa được nhận ngay.</>}
      </div>

      {area.waiting > 0 && (
        <div className="space-y-3 rounded-lg border border-orange-200 p-3">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-orange-700">
            <span>Khách đang chờ nhận tin</span>
            <span className="text-lg text-orange-600">{area.waiting} <span className="text-xs font-medium">khách đang chờ</span></span>
          </div>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="size-4 accent-orange-500" />
            Gửi thông báo mở vùng cho {pendingCustomers} khách chưa được thông báo
          </label>
          {notify && (
            <>
              <div>
                <p className="mb-1 text-xs text-muted">Kênh gửi tự động:</p>
                <div className="grid grid-cols-3 overflow-hidden rounded-lg border border-line text-sm">
                  {([["sms", "SMS"], ["zns", "Zalo ZNS"], ["app", "Thông báo App"]] as const).map(([k, l]) => (
                    <button key={k} type="button" onClick={() => setChannel(k)}
                      className={`h-9 ${channel === k ? "bg-cta font-semibold text-white" : "bg-white text-ink hover:bg-slate-50"}`}>{l}</button>
                  ))}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 text-sm italic text-muted">
                <p className="mb-1 text-[11px] font-semibold not-italic uppercase text-muted">
                  Bản xem trước tin gửi {channel === "app" && <span className="ml-2 normal-case text-emerald-600">Tiết kiệm 100% chi phí gửi app</span>}
                </p>
                “Dịch vụ sửa chữa tại nhà HomeFix đã chính thức có mặt tại {area.name}. Đặt lịch thợ ngay hôm nay!”
              </div>
            </>
          )}
        </div>
      )}

      <div>
        <label className="mb-1 flex justify-between text-sm font-semibold text-ink">
          <span>Lý do bật khu vực <span className="text-red-500">*</span></span>
          <span className="text-xs font-normal text-muted">Ghi nhận nhật ký kiểm toán</span>
        </label>
        <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} className={input} placeholder="Ví dụ: Đã bổ sung đủ KTV điện lạnh…" />
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
    </Modal>
  )
}

const OFF_REASONS = ["Mưa bão ngập lụt cục bộ", "Thiếu KTV phục vụ", "Bảo trì hệ thống khu vực", "Sự kiện/ cấm đường", "Khác"]
const CHIPS: { label: string; hours?: number; eod?: boolean }[] = [
  { label: "2 giờ", hours: 2 }, { label: "Hết hôm nay", eod: true }, { label: "24 giờ", hours: 24 }, { label: "3 ngày", hours: 72 },
]

const toLocal = (d: Date) => {
  const p = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

function DisableDialog({ area, onClose, onDone }: Omit<Props, "mode">) {
  const [pending, start] = useTransition()
  const [timed, setTimed] = useState(true)
  const [chip, setChip] = useState(2)
  const [at, setAt] = useState(() => toLocal(new Date(Date.now() + 24 * 3600 * 1000)))
  const [remind, setRemind] = useState(true)
  const [reason, setReason] = useState(OFF_REASONS[0])
  const [note, setNote] = useState("")
  const [error, setError] = useState("")

  function pickChip(i: number) {
    setChip(i)
    const c = CHIPS[i]
    const d = new Date()
    if (c.eod) d.setHours(23, 59, 0, 0)
    else d.setHours(d.getHours() + (c.hours ?? 0))
    setAt(toLocal(d))
  }

  function submit() {
    if (timed && !at) return setError("Vui lòng chọn thời điểm tự bật lại.")
    setError("")
    start(async () => {
      const r = await disableArea({ code: area.code, reason, note, reenableAt: timed ? new Date(at).toISOString() : undefined })
      r.ok ? onDone(r.message) : setError(r.error)
    })
  }

  const when = timed && at ? `${at.slice(11, 16)} ${at.slice(8, 10)}/${at.slice(5, 7)}` : ""
  return (
    <Modal
      title={`Tắt khu vực ‘${area.name}’?`} sub={`Mã vùng điều phối: ${area.code} • ${area.city}`}
      icon={<PowerOff className="size-5" />} tone="danger" onClose={onClose}
      footer={<>
        <button onClick={onClose} className={btnGhost}>Hủy</button>
        <button onClick={submit} disabled={pending} className="h-10 rounded-lg bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">
          {pending ? "Đang xử lý…" : "Xác nhận tắt khu vực"}
        </button>
      </>}
    >
      <div className="space-y-1.5 rounded-lg bg-slate-50 p-3 text-sm text-ink">
        <p className="text-[11px] font-bold uppercase text-muted">Đánh giá tác động vận hành tức thì</p>
        <p>Khách đặt đơn trong khu vực này sẽ thấy thông báo: <b>“Hệ thống chưa hỗ trợ khu vực này”</b></p>
        <p><b>{Math.min(6, Math.ceil(area.orders30d / 50))} đơn</b> đang thực hiện vẫn được tiếp tục hoàn tất bình thường</p>
        <p><b>{area.registered} KTV</b> đăng ký tại đây sẽ tạm thời không nhận thêm đơn mới tại khu vực này</p>
      </div>

      <div>
        <p className="mb-2 text-sm font-bold text-ink">Thời gian tắt</p>
        <div className="grid grid-cols-2 gap-3">
          {[{ v: false, t: "Thủ công", s: "Tắt đến khi tôi bật lại thủ công" }, { v: true, t: "Có hẹn giờ", s: "Tự động bật lại" }].map((o) => (
            <button key={o.t} type="button" onClick={() => setTimed(o.v)}
              className={`rounded-lg border p-3 text-left ${timed === o.v ? "border-cta ring-1 ring-cta" : "border-line"}`}>
              <p className="text-sm font-semibold text-ink">{o.t}</p>
              <p className={`text-xs ${timed === o.v ? "text-cta" : "text-muted"}`}>{o.s}</p>
            </button>
          ))}
        </div>
      </div>

      {timed && (
        <div className="space-y-2 rounded-lg bg-slate-50 p-3">
          <p className="text-xs text-muted">Tự bật lại vào:</p>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3 top-2.5 size-4 text-muted" />
            <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} className={`${input} pl-9`} />
          </div>
          <div className="flex flex-wrap gap-2">
            {CHIPS.map((c, i) => (
              <button key={c.label} type="button" onClick={() => pickChip(i)}
                className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${chip === i ? "border-cta bg-cta text-white" : "border-line bg-white text-ink"}`}>
                {c.label}{chip === i ? " (Đã chọn)" : ""}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={remind} onChange={(e) => setRemind(e.target.checked)} className="size-4 accent-orange-500" />
            Nhắc tôi qua thông báo 30 phút trước khi tự bật
          </label>
        </div>
      )}

      <div>
        <label className="mb-1 block text-sm font-semibold text-ink">Lý do tắt <span className="text-red-500">*</span></label>
        <select value={reason} onChange={(e) => setReason(e.target.value)} className={input}>
          {OFF_REASONS.map((r) => <option key={r}>{r}</option>)}
        </select>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={`${input} mt-2`} placeholder="Ghi chú thêm (không bắt buộc)" />
      </div>

      <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
        <p className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase"><MessageSquare className="size-3" /> Xem trước thông báo khách hàng sẽ thấy</p>
        “{area.offMessage}{when ? ` Dự kiến hoạt động lại: ${when}.` : ""}”
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
    </Modal>
  )
}