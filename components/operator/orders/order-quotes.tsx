// components/operator/orders/order-quotes.tsx
"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { getOrderQuote, listOrderQuotes } from "@/lib/operator/order-read";
import {
  QUOTE_STATUS_LABEL,
  fmtDateTime,
  fmtRange,
  formatVnd,
  type Quote,
  type QuoteStatus,
} from "@/lib/operator/order-types";
import { useAsync } from "@/components/operator/shared/use-async";
import { Pagination } from "@/components/operator/shared/pagination";
import { Card } from "./order-ui";

const SIZE = 20;

const STATUS_STYLE: Record<QuoteStatus, string> = {
  invited: "bg-slate-100 text-slate-600",
  pending: "bg-amber-50 text-amber-700",
  accepted: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-600",
  expired: "bg-slate-100 text-slate-600",
};

const info = (label: string, value: string | number | null | undefined) => (
  <div className="flex justify-between gap-3">
    <span className="text-slate-500">{label}</span>
    <span className="text-right font-medium">{value ?? "—"}</span>
  </div>
);

function QuoteRow({ orderId, quote }: { orderId: string; quote: Quote }) {
  const [open, setOpen] = useState(false);
  // Danh sách đã kèm hạng mục; mở ra thì gọi thêm API chi tiết để lấy bản mới nhất
  const detail = useAsync(
    (s) => (open ? getOrderQuote(orderId, quote.id, s) : Promise.resolve(null)),
    [open, orderId, quote.id],
  );
  const q = detail.data ?? quote;

  return (
    <li className="rounded-xl border border-slate-200">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full flex-wrap items-center gap-3 px-3.5 py-3 text-left"
      >
        <div className="min-w-40 flex-1">
          <b className="text-[13px]">{quote.techName}</b>
          <div className="text-[11px] text-slate-500">
            Mời {fmtDateTime(quote.invitedAt)} · Hết hạn {fmtDateTime(quote.expiresAt)}
          </div>
        </div>
        <b className="text-[13px]">{fmtRange(quote.minAmount, quote.maxAmount)}</b>
        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[quote.status]}`} title={quote.statusRaw}>
          {QUOTE_STATUS_LABEL[quote.status]}
        </span>
        <ChevronDown className={`size-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="grid gap-3 border-t border-slate-100 px-3.5 py-3 text-[13px]">
          <div className="grid gap-x-6 gap-y-1.5 text-xs sm:grid-cols-2">
            {info("Mã trạng thái", quote.statusRaw || null)}
            {info("Nguồn lời mời", q.invitationSource)}
            {info("Vòng mời", q.inviteRound)}
            {info("Khoảng cách", q.distanceKm == null ? null : `${q.distanceKm.toFixed(1)} km`)}
            {info("Điểm phù hợp", q.matchingScore)}
            {info("Bảo hành", q.warrantyDays == null ? null : `${q.warrantyDays} ngày`)}
            {info("Giảm giá", q.discountAmount == null ? null : formatVnd(q.discountAmount))}
            {info("Thợ phản hồi lúc", fmtDateTime(q.respondedAt))}
          </div>

          {detail.loading && !detail.data && <p className="text-xs text-slate-500">Đang tải bản chi tiết…</p>}
          {detail.error && <p className="text-xs text-red-600">{detail.error}</p>}

          {q.items.length === 0 ? (
            <p className="text-slate-500">Báo giá này chưa có hạng mục.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left">
                <thead>
                  <tr className="text-[11px] text-slate-500">
                    <th className="pb-1.5 font-semibold">Hạng mục</th>
                    <th className="pb-1.5 text-right font-semibold">SL</th>
                    <th className="pb-1.5 text-right font-semibold">Đơn giá</th>
                    <th className="pb-1.5 text-right font-semibold">Thành tiền</th>
                  </tr>
                </thead>
                <tbody>
                  {q.items.map((it) => (
                    <tr key={it.id} className="border-t border-slate-100">
                      <td className="py-1.5 pr-2">
                        {it.name}
                        {it.type && <span className="block text-[11px] text-slate-500">{it.type}</span>}
                      </td>
                      <td className="py-1.5 text-right">{it.quantity}</td>
                      <td className="py-1.5 text-right">{fmtRange(it.minUnitPrice, it.maxUnitPrice)}</td>
                      <td className="py-1.5 text-right font-semibold">
                        {fmtRange(
                          it.minUnitPrice == null ? null : it.minUnitPrice * it.quantity,
                          it.maxUnitPrice == null ? null : it.maxUnitPrice * it.quantity,
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {q.note && <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs">Ghi chú của KTV: {q.note}</p>}
        </div>
      )}
    </li>
  );
}

export function OrderQuotesTab({ orderId }: { orderId: string }) {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAsync((s) => listOrderQuotes(orderId, { page, size: SIZE }, s), [orderId, page]);
  const quotes = data?.items ?? [];

  return (
    <Card className="grid gap-3 p-4">
      <h3 className="text-sm font-bold">Lời mời và báo giá</h3>
      {loading && !data && <p className="py-4 text-center text-slate-500">Đang tải báo giá…</p>}
      {error && (
        <p className="py-4 text-center text-red-600">
          {error} <button type="button" onClick={reload} className="font-semibold underline">Thử lại</button>
        </p>
      )}
      {data && quotes.length === 0 && <p className="py-4 text-center text-slate-500">Chưa có lời mời hay báo giá nào cho đơn này.</p>}
      <ul className="grid gap-2.5">
        {quotes.map((q) => <QuoteRow key={q.id} orderId={orderId} quote={q} />)}
      </ul>
      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between text-[11.5px] text-slate-500">
          <span>Tổng cộng {data.total} lời mời và báo giá</span>
          <Pagination page={page} pages={data.totalPages} onChange={setPage} />
        </div>
      )}
    </Card>
  );
}