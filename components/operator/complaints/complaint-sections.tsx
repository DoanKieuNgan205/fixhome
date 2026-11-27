"use client"

// components/operator/complaints/complaint-sections.tsx
// Các khối bên trái trang chi tiết: nội dung, bên bị khiếu nại, bằng chứng, trao đổi nội bộ.
import { useState, useTransition } from "react"
import Link from "next/link"
import { Camera, FileText, ImageIcon, Lock, MapPin, MessageSquare, MessagesSquare, Paperclip, Phone, Quote, Scale, ShieldAlert, Star, UserRound } from "lucide-react"
import { Avatar, Card, RoleBadge } from "./complaint-ui"
import { addNote, requestEvidence } from "@/app/(operator)/operator/complaints/actions"
import type { Complaint } from "@/lib/operator/complaint-types"
import { hm, maskPhone, money, stamp } from "@/lib/operator/support-types"

type Notify = (m: string, ok?: boolean) => void

export function ContentCard({ c, now }: { c: Complaint; now: string }) {
  const p = c.complainant
  return (
    <Card icon={<FileText className="size-4" />} title="Nội dung khiếu nại" right={<span className="text-xs text-muted">Kênh: {c.channel}</span>}>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3">
        <div className="flex items-center gap-3">
          <Avatar name={p.name} size="lg" />
          <div>
            <p className="flex items-center gap-2 font-semibold text-ink">{p.name} <RoleBadge p={p} /></p>
            <p className="text-xs text-muted">SĐT: {maskPhone(p.phone)} · Gửi lúc {stamp(c.createdAt, now)}</p>
          </div>
        </div>
        <a href={`tel:${p.phone}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold hover:bg-slate-50"><Phone className="size-3.5" />Gọi {p.role === "technician" ? "KTV" : "khách"}</a>
      </div>

      <blockquote className="mt-3 flex gap-2 rounded-lg border border-line p-3 text-sm italic text-ink">
        <Quote className="size-4 shrink-0 text-orange-400" />“{c.body}”
      </blockquote>

      {c.files.length > 0 && (
        <>
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-muted">Hình ảnh đính kèm ({c.files.length})</p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {c.files.map((f) => (
              <div key={f.name} className="flex items-center gap-3 rounded-lg border border-line bg-slate-50 p-2.5">
                <span className="grid size-12 shrink-0 place-items-center rounded bg-slate-200 text-slate-500"><ImageIcon className="size-5" /></span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{f.name}</p>
                  <p className="text-xs text-muted">{f.size} · {f.label}</p>
                  <button type="button" className="text-xs font-semibold text-orange-600 hover:underline">Xem đầy đủ</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-100 bg-blue-50/60 p-3">
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-ink">#{c.order.code} · {c.order.title}</p>
          <p className="mt-0.5 text-xs text-muted">{c.order.address}</p>
          <p className="mt-0.5 text-xs text-muted">{stamp(c.order.at, now)} · {money(c.order.price)} · <b className="text-orange-600">{c.order.status}</b></p>
        </div>
        <Link href="/operator/orders" className="text-xs font-semibold text-cta hover:underline">Chi tiết đơn →</Link>
      </div>
    </Card>
  )
}

export function RespondentCard({ c }: { c: Complaint }) {
  const p = c.respondent
  const isKtv = p.role === "technician"
  return (
    <Card icon={<UserRound className="size-4" />} title={isKtv ? "Bên bị khiếu nại" : "Bên bị khiếu nại (Khách hàng)"} right={isKtv && p.team ? <span className="text-xs text-muted">{p.team}</span> : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar name={p.name} size="lg" />
          <div>
            <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
              {p.name} <RoleBadge p={p} />
              {isKtv && p.rating && <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700"><Star className="size-3 fill-current" />{p.rating}</span>}
            </p>
            <p className="text-xs text-muted">SĐT: {maskPhone(p.phone)}{isKtv && p.experience ? ` · Kinh nghiệm: ${p.experience}` : ""}</p>
          </div>
        </div>
        <a href={`tel:${p.phone}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-semibold hover:bg-slate-50"><Phone className="size-3.5" />Gọi {isKtv ? "KTV" : "khách"}</a>
      </div>
    </Card>
  )
}

export function EvidenceCard({ c, now, canAct, notify }: { c: Complaint; now: string; canAct: boolean; notify: Notify }) {
  const [pending, start] = useTransition()
  const [open, setOpen] = useState(false)
  const e = c.evidence
  const send = (to: "customer" | "technician" | "both") => {
    setOpen(false)
    start(async () => { const r = await requestEvidence(c.code, to); r.ok ? notify(r.message) : notify(r.error, false) })
  }
  const tiles = [
    { icon: <Camera className="size-4" />, tone: "border-blue-100 bg-blue-50/60 text-blue-700", title: `Ảnh hiện trường (${e.photos.count})`, line: e.photos.complete ? "Đầy đủ góc" : "Thiếu một số góc chụp" },
    { icon: <MapPin className="size-4" />, tone: "border-emerald-100 bg-emerald-50/60 text-emerald-700", title: `GPS check-in · ${e.gps.minutes} phút`, line: `Đến ${hm(e.gps.checkIn)} · Rời ${hm(e.gps.checkOut)}${e.gps.matched ? "" : " (lệch vị trí)"}` },
    { icon: <Phone className="size-4" />, tone: "border-violet-100 bg-violet-50/60 text-violet-700", title: `Lịch sử cuộc gọi (${e.calls.count})`, line: e.calls.recorded ? "Ghi âm tự động" : "Không có ghi âm" },
    { icon: <MessageSquare className="size-4" />, tone: "border-cyan-100 bg-cyan-50/60 text-cyan-700", title: "Tin nhắn trong app", line: `${e.chat.count} trao đổi` },
  ]
  return (
    <Card icon={<Scale className="size-4" />} title="Bằng chứng & Thẩm định giá" right={<span className="text-xs text-muted">Đối soát dữ liệu hệ thống</span>}>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((t) => (
          <button key={t.title} type="button" className={`rounded-lg border p-3 text-left ${t.tone}`}>
            <span className="flex items-center gap-1.5 text-xs font-bold">{t.icon}{t.title}</span>
            <span className="mt-1 block text-xs text-ink/70">{t.line}</span>
          </button>
        ))}
      </div>
      <div className="relative mt-3 flex flex-wrap items-center justify-between gap-2">
        <button disabled={!canAct || pending} onClick={() => setOpen((v) => !v)} className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-white px-3 text-xs font-semibold hover:bg-slate-50 disabled:opacity-50">
          <Paperclip className="size-3.5" />Yêu cầu thêm bằng chứng
        </button>
        {open && (
          <div className="absolute bottom-11 left-0 z-10 w-56 rounded-lg border border-line bg-white p-1 shadow-lg">
            {([["customer", "Gửi cho khách hàng"], ["technician", "Gửi cho kỹ thuật viên"], ["both", "Gửi cho cả hai bên"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => send(k)} className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-slate-50">{l}</button>
            ))}
          </div>
        )}
        <span className="text-xs text-muted">Cập nhật lần cuối: {stamp(e.updatedAt, now)}</span>
      </div>
    </Card>
  )
}

export function NotesCard({ c, now, canAct, notify }: { c: Complaint; now: string; canAct: boolean; notify: Notify }) {
  const [text, setText] = useState("")
  const [pending, start] = useTransition()
  const submit = () => start(async () => {
    const r = await addNote(c.code, text)
    if (r.ok) { setText(""); notify(r.message) } else notify(r.error, false)
  })
  return (
    <Card icon={<MessagesSquare className="size-4" />} title="Trao đổi & Ghi chú nội bộ"
      right={<span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800"><Lock className="size-3" />Bảo mật nội bộ</span>}>
      <div className="space-y-3">
        {c.notes.map((n) => (
          <div key={n.id} className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm">
            <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-amber-800">
              {n.system ? <ShieldAlert className="size-3.5" /> : <Lock className="size-3.5" />}
              {hm(n.at)} · {n.author}{n.system ? " · Hệ thống tự động" : " · Chỉ nhân viên thấy"}
            </p>
            <p className="whitespace-pre-wrap text-ink">{n.text}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 rounded-lg border border-line p-2">
        <textarea value={text} onChange={(e) => setText(e.target.value)} disabled={!canAct} rows={1} maxLength={1000}
          placeholder={canAct ? "Thêm ghi chú nội bộ hoặc kết quả liên hệ…" : "Nhận xử lý khiếu nại để thêm ghi chú"}
          className="min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm outline-none disabled:cursor-not-allowed" />
        <button onClick={submit} disabled={!canAct || pending || !text.trim()} className="h-9 rounded-lg bg-cta px-4 text-sm font-semibold text-white disabled:opacity-50">{pending ? "Đang lưu…" : "Lưu"}</button>
      </div>
    </Card>
  )
}