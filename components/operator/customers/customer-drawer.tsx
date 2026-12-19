"use client"

// components/operator/customers/customer-drawer.tsx
// Ngăn "Hồ sơ chi tiết khách hàng" trượt từ bên phải.
import Link from "next/link"
import { useEffect, useState, useTransition } from "react"
import {
  Eye, EyeOff, FileText, History, Mail, MapPin, MessageSquare, Phone, Plus, Receipt, ShieldAlert, ShieldCheck, TriangleAlert, Wrench, X,
} from "lucide-react"
import { Avatar } from "../support/support-ui"
import { AccountBadge, VipBadge } from "./customer-ui"
import { addCustomerNote, recordViolation, revealContact, VIOLATION_REASONS } from "@/app/(operator)/operator/customers/actions"
import {
  ORDER_STATUS_LABEL, fmtDate, fmtDateTime, maskEmail, type Customer, type OrderStatus,
} from "@/lib/operator/customer-types"
import { maskPhone, money } from "@/lib/operator/support-types"

const ORDER_CLS: Record<OrderStatus, string> = {
  done: "bg-emerald-50 text-emerald-700", cancelled_by_customer: "bg-slate-100 text-slate-600", unpriced: "bg-amber-50 text-amber-700", in_progress: "bg-blue-50 text-blue-700",
}
const CASE_CLS = { green: "bg-emerald-50 text-emerald-700", blue: "bg-blue-50 text-blue-700", amber: "bg-amber-50 text-amber-700", red: "bg-red-50 text-red-600", orange: "bg-orange-50 text-orange-600", purple: "bg-violet-50 text-violet-700", gray: "bg-slate-100 text-slate-600" } as const

function Section({ icon, title, right, children }: { icon: React.ReactNode; title: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink"><span className="text-orange-500">{icon}</span>{title}</h3>{right}
      </div>
      {children}
    </section>
  )
}

export function CustomerDrawer({ c, onClose }: { c: Customer; onClose: () => void }) {
  const [reveal, setReveal] = useState<{ phone: string; email: string } | null>(null)
  const [note, setNote] = useState("")
  const [vOpen, setVOpen] = useState(false)
  const [reason, setReason] = useState<string>(VIOLATION_REASONS[0])
  const [vNote, setVNote] = useState("")
  const [toast, setToast] = useState<{ m: string; ok: boolean } | null>(null)
  const [pending, start] = useTransition()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])

  const say = (m: string, ok = true) => setToast({ m, ok })

  function toggleReveal() {
    if (reveal) return setReveal(null)
    start(async () => { const r = await revealContact(c.code); r.ok ? setReveal({ phone: r.phone, email: r.email }) : say(r.error, false) })
  }
  function call() {
    start(async () => { const r = await revealContact(c.code); r.ok ? (window.location.href = `tel:${r.phone}`) : say(r.error, false) })
  }
  function saveNote() {
    start(async () => { const r = await addCustomerNote(c.code, note); if (r.ok) { setNote(""); say(r.message) } else say(r.error, false) })
  }
  function saveViolation() {
    start(async () => { const r = await recordViolation(c.code, reason, vNote); if (r.ok) { setVOpen(false); setVNote(""); say(r.message) } else say(r.error, false) })
  }

  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-[440px] flex-col bg-white shadow-2xl" role="dialog" aria-label="Hồ sơ chi tiết khách hàng">
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Hồ sơ chi tiết khách hàng</p>
          <button onClick={onClose} aria-label="Đóng" className="rounded p-1 hover:bg-slate-100"><X className="size-4" /></button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div className="flex items-center gap-3">
            <Avatar name={c.name} size="lg" className="!size-12 !text-base" />
            <div>
              <p className="flex flex-wrap items-center gap-2 text-lg font-bold text-ink">{c.name}{c.vip && <VipBadge />}<AccountBadge status={c.status} /></p>
              <p className="text-xs text-muted">{c.code} · Khách hàng từ {new Date(c.joinedAt).toLocaleDateString("vi-VN", { month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" })}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-blue-100 bg-blue-50 p-3"><p className="text-xl font-bold text-ink">{c.ordersTotal} đơn</p><p className="text-xs text-muted">Tổng số đơn đã đặt</p></div>
            <div className="rounded-lg border border-orange-100 bg-orange-50 p-3"><p className="text-xl font-bold text-ink">{c.complaints} khiếu nại</p><p className="text-xs text-muted">Đã giải quyết / đang xử lý</p></div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line px-3 py-2 text-xs text-ink">
            <span className="inline-flex items-center gap-1.5"><Phone className="size-3.5 text-muted" />{reveal ? reveal.phone : maskPhone(c.phone)}</span>
            <span className="inline-flex items-center gap-1.5"><Mail className="size-3.5 text-muted" />{reveal ? reveal.email : maskEmail(c.email)}</span>
            <button onClick={toggleReveal} disabled={pending} className="inline-flex items-center gap-1 rounded border border-line px-2 py-1 font-semibold hover:bg-slate-50">
              {reveal ? <><EyeOff className="size-3" />Ẩn số</> : <><Eye className="size-3" />Hiện số</>}
            </button>
          </div>

          <Section icon={<MapPin className="size-4" />} title={`Địa chỉ đã lưu (${c.addresses.length})`}>
            {c.addresses.map((a) => (
              <div key={a.line} className="rounded-lg border border-line p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-ink">{a.line}</p>
                  <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${a.isDefault ? "bg-orange-50 text-orange-600" : "bg-slate-100 text-slate-600"}`}>{a.label}</span>
                </div>
                {a.lastUsed && <p className="mt-1 text-xs text-muted">Ghi chú: {a.lastUsed}</p>}
              </div>
            ))}
          </Section>

          <Section icon={<Wrench className="size-4" />} title={`Thiết bị đã sửa (${c.devices.length})`}>
            {c.devices.map((d) => (
              <div key={d.name} className="flex items-start justify-between gap-2 rounded-lg border border-line p-3 text-sm">
                <div><p className="font-semibold text-ink">{d.name}</p><p className="text-xs text-muted">{d.lastRepair} ({d.note})</p></div>
                <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">{d.tag}</span>
              </div>
            ))}
          </Section>

          <Section icon={<Receipt className="size-4" />} title={`${c.orders.length} đơn gần nhất`} right={<Link href="/operator/orders" className="text-xs font-semibold text-cta hover:underline">Xem tất cả</Link>}>
            <div className="flex flex-wrap gap-2">
              <button onClick={call} disabled={pending} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-semibold hover:bg-slate-50"><Phone className="size-3.5" />Gọi khách ({maskPhone(c.phone).replace(/ /g, ".")})</button>
              <Link href={`/operator/orders/create?customer=${c.code}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cta px-3 text-xs font-semibold text-white"><Plus className="size-3.5" />Tạo đơn hộ khách</Link>
              <button onClick={() => setVOpen(true)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-600 hover:bg-red-50"><ShieldAlert className="size-3.5" />Ghi nhận vi phạm</button>
            </div>
            <div className="divide-y divide-line rounded-lg border border-line">
              {c.orders.map((o) => (
                <div key={o.code} className="flex items-start justify-between gap-3 px-3 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate text-ink"><Link href="/operator/orders" className="font-semibold text-cta hover:underline">#{o.code}</Link> {o.title}</p>
                    <p className="text-xs text-muted">{fmtDate(o.date)}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${ORDER_CLS[o.status]}`}>{ORDER_STATUS_LABEL[o.status]}</span>
                    <p className="mt-0.5 text-xs font-semibold text-ink">{o.price === null ? "Chưa có giá" : o.price === 0 ? "Không thu" : money(o.price)}</p>
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section icon={<MessageSquare className="size-4" />} title={`Yêu cầu hỗ trợ & khiếu nại trước đây (${c.cases.length})`}>
            {c.cases.map((k) => (
              <Link key={k.code} href={k.kind === "complaint" ? `/operator/complaints/${k.code}` : `/operator/support/${k.code}`} className="flex items-start gap-3 rounded-lg border border-line p-3 hover:bg-slate-50">
                <span className={`grid size-8 shrink-0 place-items-center rounded ${k.kind === "complaint" ? "bg-red-50 text-red-500" : "bg-blue-50 text-blue-500"}`}>{k.kind === "complaint" ? <TriangleAlert className="size-4" /> : <FileText className="size-4" />}</span>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center justify-between gap-1 text-xs"><b className="text-ink">#{k.code}</b><span className="text-muted">{k.date}</span></p>
                  <p className="truncate text-sm text-ink">{k.subject}</p>
                </div>
                <span className={`shrink-0 self-start rounded px-1.5 py-0.5 text-[10px] font-semibold ${CASE_CLS[k.tone]}`}>{k.state}</span>
              </Link>
            ))}
          </Section>

          {c.violations.length > 0 && (
            <Section icon={<ShieldCheck className="size-4" />} title={`Vi phạm đã ghi nhận (${c.violations.length})`}>
              {c.violations.map((v, i) => (
                <div key={i} className="rounded-lg border border-red-100 bg-red-50/60 p-3 text-sm">
                  <p className="font-semibold text-red-700">{v.reason}</p><p className="text-ink">{v.note}</p>
                  <p className="mt-1 text-xs text-muted">{v.by} · {fmtDateTime(v.at)}</p>
                </div>
              ))}
            </Section>
          )}

          <Section icon={<History className="size-4" />} title="Ghi chú nội bộ vận hành">
            {c.notes.map((n) => (
              <div key={n.id} className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
                <p className="whitespace-pre-wrap text-ink">“{n.text}”</p>
                <p className="mt-1 flex justify-between text-xs text-muted"><span>Cập nhật bởi: {n.author}</span><span>{fmtDateTime(n.at)}</span></p>
              </div>
            ))}
            <div className="flex items-center gap-2 rounded-lg border border-line p-2">
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Thêm ghi chú mới…" className="min-w-0 flex-1 bg-transparent px-2 text-sm outline-none" />
              <button onClick={saveNote} disabled={pending || !note.trim()} className="h-8 rounded-lg bg-cta px-4 text-xs font-semibold text-white disabled:opacity-50">Lưu</button>
            </div>
          </Section>
        </div>

        {vOpen && (
          <div className="absolute inset-0 z-10 grid place-items-center bg-black/40 p-4" onClick={() => setVOpen(false)}>
            <div className="w-full rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
              <h3 className="flex items-center gap-2 font-bold text-ink"><ShieldAlert className="size-5 text-red-500" />Ghi nhận vi phạm</h3>
              <p className="mt-1 text-sm text-muted">Vi phạm được lưu vào hồ sơ {c.name}. Việc khóa tài khoản do bộ phận xử lý vi phạm quyết định.</p>
              <select value={reason} onChange={(e) => setReason(e.target.value)} className="mt-3 h-10 w-full rounded-lg border border-line px-3 text-sm">
                {VIOLATION_REASONS.map((r) => <option key={r}>{r}</option>)}
              </select>
              <textarea value={vNote} onChange={(e) => setVNote(e.target.value)} rows={3} maxLength={500} placeholder="Mô tả vi phạm (tối thiểu 5 ký tự)…" className="mt-2 w-full resize-none rounded-lg border border-line p-3 text-sm outline-none focus:border-cta" />
              <div className="mt-3 flex justify-end gap-2">
                <button onClick={() => setVOpen(false)} className="h-9 rounded-lg border border-line px-4 text-sm font-semibold">Hủy</button>
                <button onClick={saveViolation} disabled={pending || vNote.trim().length < 5} className="h-9 rounded-lg bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Đang lưu…" : "Ghi nhận"}</button>
              </div>
            </div>
          </div>
        )}

        {toast && <div role="status" className={`absolute bottom-4 left-4 right-4 rounded-lg px-4 py-3 text-sm font-semibold text-white shadow-lg ${toast.ok ? "bg-emerald-600" : "bg-red-600"}`}>{toast.m}</div>}
      </aside>
    </div>
  )
}