"use client"

import Link from "next/link"
import type { ReactNode } from "react"
import { ArrowLeft, CalendarClock, ClipboardList, ExternalLink, MessageSquareQuote } from "lucide-react"
import { getReview } from "@/lib/operator/review-read"
import { useAsync } from "@/components/operator/shared/use-async"
import { PersonChip, RatingBadge, Stars, StatusChip, fmtTime, reviewError } from "./review-ui"

const LABEL: Record<number, string> = { 5: "Rất hài lòng", 4: "Hài lòng", 3: "Bình thường", 2: "Chưa hài lòng", 1: "Rất không hài lòng" }

function Panel({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-white p-5 shadow-sm">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-ink">
        <span className="text-cta">{icon}</span>{title}
      </h2>
      {children}
    </section>
  )
}

export function ReviewDetail({ id }: { id: string }) {
  const { data: r, error, reload } = useAsync((s) => getReview(id, s), [id])

  return (
    <div className="space-y-4">
      <nav className="flex items-center gap-1.5 text-xs text-muted" aria-label="Breadcrumb">
        <Link href="/operator/reviews" className="inline-flex items-center gap-1.5 hover:text-ink">
          <ArrowLeft className="size-3.5" /> Đánh giá của khách hàng
        </Link>
        <span>&gt;</span>
        <span className="font-semibold text-ink">#{id}</span>
      </nav>

      {!r && !error && <p className="text-sm text-muted">Đang tải…</p>}
      {error && !r && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {reviewError(error)} <button type="button" onClick={reload} className="font-semibold underline">Thử lại</button>
        </p>
      )}

      {r && (
        <>
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-5 shadow-sm">
            <div className="flex items-center gap-4">
              <RatingBadge value={r.rating} big />
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl font-bold text-ink">Đánh giá #{r.id}</h1>
                  <StatusChip raw={r.statusRaw} />
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <Stars value={r.rating} size="size-4" />
                  <span className="text-sm font-semibold text-body">{LABEL[r.rating] ?? `${r.rating}/5 sao`}</span>
                </div>
              </div>
            </div>
            <Link href={`/operator/orders/${r.orderId}`} className="inline-flex h-10 items-center gap-2 rounded-lg bg-cta px-4 text-sm font-semibold text-white hover:brightness-95">
              Xem đơn #{r.orderId} <ExternalLink className="size-4" />
            </Link>
          </section>

          <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
            <Panel title="Nhận xét của khách" icon={<MessageSquareQuote className="size-4" />}>
              {r.comment ? (
                <blockquote className="rounded-xl border-l-4 border-cta bg-field/60 p-5 text-[15px] leading-relaxed text-ink">
                  {r.comment}
                </blockquote>
              ) : (
                <p className="rounded-xl bg-field/60 p-5 text-sm italic text-muted">Khách không để lại nhận xét.</p>
              )}
            </Panel>

            <div className="space-y-4">
              <Panel title="Liên quan" icon={<ClipboardList className="size-4" />}>
                <div className="space-y-3">
                  <Link href={`/operator/orders/${r.orderId}`} className="flex items-center justify-between rounded-lg border border-line p-3 hover:border-cta">
                    <span className="text-xs text-muted">Đơn hàng</span>
                    <span className="text-sm font-bold text-cta">#{r.orderId}</span>
                  </Link>
                  <div className="rounded-lg border border-line p-3"><PersonChip kind="customer" id={r.customerId} /></div>
                  <div className="rounded-lg border border-line p-3"><PersonChip kind="technician" id={r.technicianId} /></div>
                </div>
              </Panel>

              <Panel title="Thời gian" icon={<CalendarClock className="size-4" />}>
                <dl className="space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3"><dt className="text-muted">Tạo lúc</dt><dd className="font-semibold text-ink">{fmtTime(r.createdAt)}</dd></div>
                  <div className="flex items-center justify-between gap-3"><dt className="text-muted">Cập nhật lúc</dt><dd className="font-semibold text-ink">{fmtTime(r.updatedAt)}</dd></div>
                </dl>
              </Panel>
            </div>
          </div>
        </>
      )}
    </div>
  )
}