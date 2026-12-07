// components/operator/cancelled-orders/cancelled-list.tsx
"use client";

import { ArrowLeft, Search } from "lucide-react";
import Link from "next/link";
import { useReducer, useState } from "react";
import { countCancelled, listCancelled } from "@/lib/operator/order-read";
import type { CancelSource, CancelledOrder } from "@/lib/operator/order-types";
import { Pagination } from "@/components/operator/shared/pagination";
import { useToast } from "@/components/operator/shared/use-toast";
import { Card, RefundNote, SourceChip } from "@/components/operator/orders/order-ui";
import { RefundDrawer } from "./refund-drawer";

const PER_PAGE = 6;
const th = "whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-[11px] font-semibold text-slate-500";

const FILTERS: { key: CancelSource | "all"; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "customer", label: "Khách hủy" },
  { key: "ktv", label: "KTV hủy" },
  { key: "system", label: "Hệ thống tự hủy" },
];

export function CancelledList() {
  const { show, node } = useToast();
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [source, setSource] = useState<CancelSource | "all">("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<CancelledOrder | null>(null);

  const rows = listCancelled({ q, source });
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const cur = Math.min(page, pages);
  const visible = rows.slice((cur - 1) * PER_PAGE, cur * PER_PAGE);

  return (
    <div className="grid content-start gap-4">
      <nav aria-label="Điều hướng" className="flex flex-wrap items-center gap-3 text-[13px]">
        <Link
          href="/operator/orders"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold hover:bg-slate-50"
        >
          <ArrowLeft className="size-4" /> Quay lại danh sách
        </Link>
        <p className="text-slate-500">
          <Link href="/operator/orders" className="hover:text-slate-800 hover:underline">
            Tất cả đơn hàng
          </Link>
          <span className="mx-1.5">›</span>
          <span className="font-semibold text-slate-800">Đơn đã hủy</span>
        </p>
      </nav>

      <h1 className="text-[22px] font-bold text-slate-900">Đơn đã hủy</h1>

      <div>
        <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold">
          Đơn đã hủy <b className="rounded-full bg-slate-100 px-2">{countCancelled("all")}</b>
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex h-9 min-w-0 flex-1 basis-64 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 sm:max-w-[420px]">
          <Search className="size-4 text-slate-400" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Tìm theo mã đơn, khách, KTV, dịch vụ…"
            className="h-8 w-full min-w-0 text-[13px] outline-none"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={source === f.key}
              onClick={() => { setSource(f.key); setPage(1); }}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold ${
                source === f.key
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
            >
              {f.label} ({countCancelled(f.key)})
            </button>
          ))}
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-[13px]">
            <thead>
              <tr>
                <th className={th}>MÃ ĐƠN & KHÁCH HÀNG</th>
                <th className={th}>TÊN DỊCH VỤ</th>
                <th className={th}>AI HỦY?</th>
                <th className={th}>THỜI GIAN & KTV PHỤ TRÁCH</th>
                <th className={th}>LÝ DO HỦY</th>
                <th className={th}>THAO TÁC</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                    <b className="mb-1 block text-slate-800">Không có đơn hủy phù hợp</b>
                    Đổi bộ lọc hoặc từ khóa tìm kiếm.
                  </td>
                </tr>
              )}
              {visible.map((c) => (
                <tr key={c.code} className="border-t border-slate-100 align-top">
                  <td className="px-3 py-3.5">
                    <b className="text-orange-600">#{c.code}</b>
                    <div className="font-semibold">{c.customer}</div>
                    <div className="text-[11px] text-slate-500">{c.phone}</div>
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="font-semibold">{c.service}</div>
                    <div className="text-[11px] text-slate-500">{c.category}</div>
                  </td>
                  <td className="px-3 py-3.5">
                    <SourceChip source={c.source} />
                    <RefundNote refund={c.refund} />
                  </td>
                  <td className="px-3 py-3.5">
                    {c.cancelledAt}
                    <div className="text-[11px] text-slate-500">
                      {c.techName ? `KTV: ${c.techName}` : "Chưa ghép thợ"}
                    </div>
                  </td>
                  <td className="px-3 py-3.5">
                    <span className="line-clamp-3 max-w-[260px]">{c.reason}</span>
                  </td>
                  <td className="px-3 py-3.5">
                    <button
                      type="button"
                      onClick={() => setOpen(c)}
                      className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-600"
                    >
                      Chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-3.5 py-3 text-[11.5px] text-slate-500">
          <span>
            Hiển thị <b className="text-slate-800">{visible.length}</b> / {rows.length} đơn đã hủy | Tất cả yêu cầu được lưu trữ lịch sử vận hành
          </span>
          <Pagination page={cur} pages={pages} onChange={setPage} textual />
        </div>
      </Card>

      <RefundDrawer
        key={open?.code ?? "none"}
        order={open}
        onClose={() => setOpen(null)}
        onResolved={(msg) => { setOpen(null); refresh(); show(msg); }}
      />
      {node}
    </div>
  );
}