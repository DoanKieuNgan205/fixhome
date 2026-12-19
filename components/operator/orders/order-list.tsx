// components/operator/orders/order-list.tsx
"use client";

import { Download, Plus, RefreshCw, RotateCcw, UserSearch } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { downloadCsv, ordersToCsv } from "@/lib/operator/order-export";
import { listOrders } from "@/lib/operator/order-read";
import { EMPTY_FILTER, scheduleLabel, techLabel, type OrderFilter } from "@/lib/operator/order-types";
import { useAsync } from "@/components/operator/shared/use-async";
import { Pagination } from "@/components/operator/shared/pagination";
import { useToast } from "@/components/operator/shared/use-toast";
import { OrderFilters } from "./order-filters";
import { Card, StatusPill } from "./order-ui";

const SIZES = [10, 20, 50];
const COLS = 8;
const th = "whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-[11px] font-semibold text-slate-500";

export function OrderList() {
  const router = useRouter();
  const { show, node } = useToast();

  const [filter, setFilter] = useState<OrderFilter>(EMPTY_FILTER);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);

  const filterKey = JSON.stringify(filter);
  const { data, error, loading, reload } = useAsync(
    (signal) => listOrders({ page, size, filter }, signal),
    [page, size, filterKey],
  );
  const rows = data?.items ?? [];
  const total = data?.total ?? 0;
  const pages = data?.totalPages ?? 1;
  const start = (page - 1) * size;
  const hasFilter = Object.values(filter).some(Boolean);

  const apply = (f: OrderFilter) => {
    setFilter(f);
    setPage(1);
  };

  const exportCsv = () => {
    downloadCsv(`don-hang-trang-${page}.csv`, ordersToCsv(rows));
    show(`Đã xuất ${rows.length} đơn của trang này ra file CSV`);
  };

  return (
    <div className="grid content-start gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold text-slate-900">Tất cả đơn hàng</h1>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/operator/orders/manual-assignment"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold hover:bg-slate-50"
          >
            <UserSearch className="size-4" /> Đơn chờ tìm thợ thủ công
          </Link>
          <Link
            href="/operator/orders/create"
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-4 py-2 text-[13px] font-semibold text-white hover:bg-orange-600"
          >
            <Plus className="size-4" /> Tạo đơn hộ khách
          </Link>
        </div>
      </div>

      <Card>
        <OrderFilters key={filterKey} value={filter} onApply={apply} />
        <div className="flex flex-wrap items-center gap-2 px-3.5 pb-3">
          <button
            type="button"
            aria-label="Tải lại"
            onClick={() => { reload(); show("Đã tải lại danh sách"); }}
            className="grid size-9 place-items-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={rows.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-[13px] font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <Download className="size-4" /> Xuất Excel
          </button>
        </div>
        <div className="flex items-center gap-2 px-3.5 pb-3 text-[11.5px] text-slate-500">
          Tìm thấy: <b className="text-slate-800">{total}</b> kết quả
          {hasFilter && (
            <button type="button" onClick={() => apply(EMPTY_FILTER)} className="inline-flex items-center gap-1 text-blue-600 hover:underline">
              <RotateCcw className="size-3" /> Đặt lại bộ lọc
            </button>
          )}
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] border-collapse text-[13px]">
            <thead>
              <tr>
                <th className={th}>MÃ ĐƠN</th>
                <th className={th}>KHÁCH HÀNG</th>
                <th className={th}>DỊCH VỤ</th>
                <th className={th}>ĐỊA CHỈ</th>
                <th className={th}>KTV</th>
                <th className={th}>GIỜ HẸN</th>
                <th className={th}>TRẠNG THÁI</th>
                <th className={th}>TÌM THỢ</th>
              </tr>
            </thead>
            <tbody>
              {loading && rows.length === 0 && (
                <tr><td colSpan={COLS} className="px-4 py-12 text-center text-slate-500">Đang tải danh sách đơn…</td></tr>
              )}
              {error && (
                <tr>
                  <td colSpan={COLS} className="px-4 py-12 text-center">
                    <b className="mb-1 block text-red-600">Không tải được danh sách đơn</b>
                    <span className="mb-3 block text-slate-500">{error}</span>
                    <button type="button" onClick={reload} className="rounded-lg border border-slate-200 px-4 py-1.5 text-[13px] font-semibold hover:bg-slate-50">
                      Thử lại
                    </button>
                  </td>
                </tr>
              )}
              {!loading && !error && rows.length === 0 && (
                <tr>
                  <td colSpan={COLS} className="px-4 py-12 text-center text-slate-500">
                    <b className="mb-1 block text-slate-800">Không có đơn nào khớp</b>
                    Thử đổi từ khóa hoặc bỏ bớt bộ lọc.
                  </td>
                </tr>
              )}
              {rows.map((o) => {
                const tech = techLabel(o);
                return (
                  <tr
                    key={o.id}
                    tabIndex={0}
                    onClick={() => router.push(`/operator/orders/${o.id}`)}
                    onKeyDown={(e) => e.key === "Enter" && router.push(`/operator/orders/${o.id}`)}
                    className="cursor-pointer border-t border-slate-100 hover:bg-slate-50"
                  >
                    <td className="px-3 py-3.5 font-bold">#{o.code}</td>
                    <td className="px-3 py-3.5">
                      <div className="font-semibold">{o.customer}</div>
                      <div className="text-[11px] text-slate-500">{o.phone}</div>
                    </td>
                    <td className="px-3 py-3.5"><span className="line-clamp-2 max-w-[160px]">{o.service}</span></td>
                    <td className="px-3 py-3.5"><span className="line-clamp-2 max-w-[240px]">{o.address}</span></td>
                    <td className="px-3 py-3.5">
                      {tech ? <span className="font-semibold">{tech}</span> : <span className="text-xs text-slate-400">Chưa phân công</span>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5">{scheduleLabel(o)}</td>
                    <td className="px-3 py-3.5"><StatusPill status={o.status} raw={o.statusRaw} /></td>
                    <td className="px-3 py-3.5 text-xs text-slate-600">{o.matchingStatus ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-3.5 py-3 text-[11.5px] text-slate-500">
          <span className="flex items-center gap-2">
            Hiển thị {rows.length ? start + 1 : 0} - {start + rows.length} trên tổng số {total} đơn
            <label className="flex items-center gap-1.5">
              Số dòng / trang:
              <select
                value={size}
                onChange={(e) => { setSize(Number(e.target.value)); setPage(1); }}
                className="h-7 rounded-md border border-slate-200 bg-white px-1.5"
              >
                {SIZES.map((n) => <option key={n} value={n}>{n} dòng</option>)}
              </select>
            </label>
          </span>
          <Pagination page={page} pages={pages} onChange={setPage} />
        </div>
      </Card>
      {node}
    </div>
  );
}