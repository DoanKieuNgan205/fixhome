// components/operator/orders/order-list.tsx
"use client";
import Link from "next/link"
import { ArrowUpDown, Download, Plus, RefreshCw, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useReducer, useState } from "react";
import { EMPTY_FILTER, countToday, listOrders, getTech, type OrderFilter, type OrderSort } from "@/lib/operator/order-read";
import { downloadCsv, ordersToCsv } from "@/lib/operator/order-export";
import { DAY_LABEL, formatVnd } from "@/lib/operator/order-types";
import { Pagination } from "@/components/operator/shared/pagination";
import { useToast } from "@/components/operator/shared/use-toast";
//import { CreateOrderForm } from "./create-order-form";
import { OrderFilters } from "./order-filters";
import { Card, PayTag, StatusPill, TechCell } from "./order-ui";

const SIZES = [10, 20, 50];
const th = "whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-[11px] font-semibold text-slate-500";

export function OrderList() {
  const router = useRouter();
  const { show, node } = useToast();
  const [, refresh] = useReducer((n: number) => n + 1, 0);

  const [filter, setFilter] = useState<OrderFilter>(EMPTY_FILTER);
  const [sort, setSort] = useState<OrderSort | null>(null);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  //const [creating, setCreating] = useState(false);

  const rows = listOrders(filter, sort);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const cur = Math.min(page, pages);
  const start = (cur - 1) * size;
  const visible = rows.slice(start, start + size);
  const filtering = filter.q || filter.area !== "all" || filter.status !== "all" || filter.day !== "all";

  const toggleSort = (key: OrderSort["key"]) =>
    setSort((s) => (s?.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));

  const exportCsv = () => {
    downloadCsv(`don-hang-${new Date().toISOString().slice(0, 10)}.csv`, ordersToCsv(rows));
    show(`Đã xuất ${rows.length} đơn ra file CSV`);
  };

  return (
    <div className="grid content-start gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[22px] font-bold text-slate-900">Tất cả đơn hàng</h1>
        <Link
            href="/operator/orders/create"
            className="inline-flex items-center gap-1.5 rounded-lg bg-cta px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90"
            >
            <Plus className="size-4" /> Tạo đơn hộ khách
            </Link>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold">
          <span className="size-1.5 rounded-full bg-red-500" />
          {countToday()} đơn hôm nay
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="Tải lại"
            onClick={() => { refresh(); show("Đã tải lại danh sách"); }}
            className="grid size-9 place-items-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
          >
            <RefreshCw className="size-4" />
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-[13px] font-semibold text-white hover:bg-slate-800"
          >
            <Download className="size-4" /> Xuất Excel
          </button>
        </div>
      </div>

      <Card>
        <OrderFilters key={JSON.stringify(filter)} value={filter} onApply={(f) => { setFilter(f); setPage(1); }} />
        <div className="flex items-center gap-2 px-3.5 pb-3 text-[11.5px] text-slate-500">
          Tìm thấy: <b className="text-slate-800">{rows.length}</b> kết quả
          {filtering ? (
            <button
              type="button"
              onClick={() => { setFilter(EMPTY_FILTER); setPage(1); }}
              className="inline-flex items-center gap-1 text-blue-600 hover:underline"
            >
              <RotateCcw className="size-3" /> Đặt lại bộ lọc
            </button>
          ) : null}
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-[13px]">
            <thead>
              <tr>
                <th className={th}>
                  <button type="button" onClick={() => toggleSort("code")} className="inline-flex items-center gap-1">
                    MÃ ĐƠN <ArrowUpDown className="size-3" />
                  </button>
                </th>
                <th className={th}>
                  <button type="button" onClick={() => toggleSort("customer")} className="inline-flex items-center gap-1">
                    KHÁCH HÀNG <ArrowUpDown className="size-3" />
                  </button>
                </th>
                <th className={th}>DỊCH VỤ</th>
                <th className={th}>KTV PHỤ TRÁCH</th>
                <th className={th}>NGÀY HẸN</th>
                <th className={th}>TRẠNG THÁI</th>
                <th className={th}>TỔNG TIỀN</th>
                <th className={th}>THU TIỀN MẶT</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-slate-500">
                    <b className="mb-1 block text-slate-800">Không có đơn nào khớp</b>
                    Thử đổi từ khóa hoặc đặt lại bộ lọc.
                  </td>
                </tr>
              )}
              {visible.map((o) => (
                <tr
                  key={o.code}
                  tabIndex={0}
                  onClick={() => router.push(`/operator/orders/${o.code}`)}
                  onKeyDown={(e) => e.key === "Enter" && router.push(`/operator/orders/${o.code}`)}
                  className="cursor-pointer border-t border-slate-100 hover:bg-slate-50"
                >
                  <td className="px-3 py-3.5 font-bold">#{o.code}</td>
                  <td className="px-3 py-3.5">
                    <div className="font-semibold">{o.customer}</div>
                    <div className="text-[11px] text-slate-500">{o.phone}</div>
                  </td>
                  <td className="px-3 py-3.5"><span className="line-clamp-2 max-w-[230px]">{o.service}</span></td>
                  <td className="px-3 py-3.5"><TechCell tech={getTech(o.techId)} /></td>
                  <td className="whitespace-nowrap px-3 py-3.5">
                    <b>{o.slot}</b> <span className="text-[11px] text-slate-500">{DAY_LABEL[o.day]}</span>
                  </td>
                  <td className="px-3 py-3.5"><StatusPill status={o.status} /></td>
                  <td className="whitespace-nowrap px-3 py-3.5 font-semibold">{formatVnd(o.price)}</td>
                  <td className="px-3 py-3.5"><PayTag pay={o.pay} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-3.5 py-3 text-[11.5px] text-slate-500">
          <span className="flex items-center gap-2">
            Hiển thị {rows.length ? start + 1 : 0} - {Math.min(start + size, rows.length)} trên tổng số {rows.length} đơn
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
          <Pagination page={cur} pages={pages} onChange={setPage} />
        </div>
      </Card>

      {node}
    </div>
  );
}