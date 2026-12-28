// components/operator/orders/order-list.tsx
"use client";

import { ChevronRight, Download, MapPin, RefreshCw, UserSearch, Wrench, Zap } from "lucide-react";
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
const th = "whitespace-nowrap bg-slate-50/80 px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500";
const td = "px-4 py-4 align-middle";

// Tab lọc nhanh theo trạng thái tìm thợ (mã backend đã thấy trên danh sách).
const TABS = [
  { label: "Tất cả", value: "" },
  { label: "Đã có thợ", value: "COMPLETED" },
  { label: "Không tìm được thợ", value: "EXHAUSTED" },
  { label: "Đã hủy", value: "CANCELLED" },
];

const TONES = [
  "bg-blue-100 text-blue-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-700",
  "bg-violet-100 text-violet-700",
  "bg-rose-100 text-rose-700",
];

function Avatar({ name }: { name: string }) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const text = name === "—" || parts.length === 0 ? "?" : parts.slice(-2).map((w) => w[0]).join("").toUpperCase();
  const sum = [...name].reduce((s, c) => s + c.charCodeAt(0), 0);
  return (
    <span className={`grid size-9 shrink-0 place-items-center rounded-full text-[12px] font-bold ${TONES[sum % TONES.length]}`}>
      {text}
    </span>
  );
}

/** KTV chưa có tên thật (chỉ "KTV #6") thì dùng icon cờ lê thay cho chữ cái. */
function TechAvatar({ name }: { name: string }) {
  if (/^KTV\s*#/i.test(name)) {
    return (
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-600">
        <Wrench className="size-4" aria-hidden />
      </span>
    );
  }
  return <Avatar name={name} />;
}

/** Mờ phần đầu "RO-20261219-", đậm phần đuôi để dễ phân biệt các đơn. */
function OrderCode({ code }: { code: string }) {
  const i = code.lastIndexOf("-");
  if (i < 0) return <span className="font-bold text-slate-900">#{code}</span>;
  return (
    <span className="text-[13px] tabular-nums">
      <span className="text-slate-400">#{code.slice(0, i + 1)}</span>
      <span className="font-bold text-slate-900">{code.slice(i + 1)}</span>
    </span>
  );
}

/** Bỏ "Việt Nam", mã bưu chính, đoạn bị lặp; địa chỉ đầy đủ hiện khi rê chuột. */
function shortAddress(a: string) {
  const seen = new Set<string>();
  return a
    .replace(/,?\s*Việt Nam/gi, "")
    .split(",")
    .map((s) => s.trim().replace(/\s\d{5,6}$/, ""))
    .filter((s, i, arr) => {
      if (!s) return false;
      if (/^[\d/]+$/.test(s) && arr[i + 1]?.startsWith(s)) return false;
      const k = s.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .join(", ");
}

function shortDate(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)} · ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function OrderList({
  readOnly = false,
  basePath = "/operator/orders",
}: {
  /** Chế độ chỉ xem (dùng cho admin): ẩn các nút thao tác của nhân viên vận hành. */
  readOnly?: boolean;
  /** Đường dẫn gốc của trang chi tiết đơn. */
  basePath?: string;
}) {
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

  const apply = (f: OrderFilter) => {
    setFilter(f);
    setPage(1);
  };

  const exportCsv = () => {
    downloadCsv(`don-hang-trang-${page}.csv`, ordersToCsv(rows));
    show(`Đã xuất ${rows.length} đơn của trang này ra file CSV`);
  };

  return (
    <div className="grid content-start gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-slate-900">Tất cả đơn hàng</h1>
          <p className="mt-1 text-[13px] text-slate-500">
            {readOnly
              ? "Theo dõi và tra cứu toàn bộ đơn sửa chữa của khách."
              : "Theo dõi, lọc và xử lý toàn bộ đơn sửa chữa của khách."}
          </p>
        </div>
        {!readOnly && (
          <Link
            href="/operator/orders/manual-assignment"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <UserSearch className="size-4" /> Đơn chờ tìm thợ thủ công
          </Link>
        )}
      </div>

      <Card className="overflow-hidden shadow-sm">
        <div className="flex flex-wrap gap-1 border-b border-slate-100 px-3.5 pt-2">
          {TABS.map((t) => {
            const active = filter.matchingStatus === t.value;
            return (
              <button
                key={t.label}
                type="button"
                onClick={() => apply({ ...filter, matchingStatus: t.value })}
                className={`-mb-px border-b-2 px-3 py-2.5 text-[13px] font-semibold transition ${
                  active ? "border-blue-600 text-blue-700" : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <OrderFilters key={filterKey} value={filter} onApply={apply} />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-3.5 py-2.5">
          <span className="text-[12px] text-slate-500">
            Tìm thấy <b className="text-slate-800">{total}</b> kết quả
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Tải lại"
              title="Tải lại"
              onClick={() => { reload(); show("Đã tải lại danh sách"); }}
              className="grid size-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={exportCsv}
              disabled={rows.length === 0}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[12.5px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="size-4" /> Xuất CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border-t border-slate-100">
          <table className="w-full min-w-[1040px] border-collapse text-[13px]">
            <thead>
              <tr>
                <th className={th}>Mã đơn</th>
                <th className={th}>Khách hàng</th>
                <th className={th}>Dịch vụ</th>
                <th className={th}>Địa chỉ</th>
                <th className={th}>KTV</th>
                <th className={th}>Giờ hẹn</th>
                <th className={th}>Trạng thái</th>
                <th className={`${th} w-10`} aria-hidden />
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
                const techName = o.techName ?? tech;
                return (
                  <tr
                    key={o.id}
                    tabIndex={0}
                    onClick={() => router.push(`${basePath}/${o.id}`)}
                    onKeyDown={(e) => e.key === "Enter" && router.push(`${basePath}/${o.id}`)}
                    className="group cursor-pointer border-t border-slate-100 transition hover:bg-blue-50/40 focus:bg-blue-50/40 focus:outline-none"
                  >
                    <td className={`${td} whitespace-nowrap`}>
                      <OrderCode code={o.code} />
                      <div className="mt-0.5 text-[11.5px] text-slate-400">Tạo {shortDate(o.createdAt)}</div>
                    </td>
                    <td className={td}>
                      <div className="flex items-center gap-3">
                        <Avatar name={o.customer} />
                        <div className="min-w-0">
                          <div className="truncate text-[14px] font-semibold text-slate-900">{o.customer}</div>
                          <div className="text-[11.5px] text-slate-500">{o.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td className={td}>
                      <span
                        title={o.service}
                        className="inline-block max-w-[150px] truncate rounded-md bg-slate-100 px-2.5 py-1 text-[12px] font-medium text-slate-700"
                      >
                        {o.service}
                      </span>
                    </td>
                    <td className={td}>
                      <div className="flex max-w-[260px] items-start gap-1.5 text-slate-600" title={o.address}>
                        <MapPin className="mt-0.5 size-3.5 shrink-0 text-slate-400" aria-hidden />
                        <span className="line-clamp-2">{shortAddress(o.address)}</span>
                      </div>
                    </td>
                    <td className={td}>
                      {techName ? (
                        <div className="flex items-center gap-2.5">
                          <TechAvatar name={techName} />
                          <span className="font-medium text-slate-800">{techName}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Chưa phân công</span>
                      )}
                    </td>
                    <td className={`${td} whitespace-nowrap`}>
                      {o.scheduledAt ? (
                        <span className="font-medium text-slate-800">{scheduleLabel(o)}</span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-400">
                          <Zap className="size-3.5" aria-hidden /> {scheduleLabel(o)}
                        </span>
                      )}
                    </td>
                    <td className={td} title={o.matchingStatus ?? undefined}>
                      <StatusPill status={o.status} raw={o.statusRaw} />
                    </td>
                    <td className="w-10 pr-3 text-right">
                      <ChevronRight
                        className="ml-auto size-4 text-slate-300 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100"
                        aria-hidden
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-3.5 py-3 text-[12px] text-slate-500">
          <span className="flex flex-wrap items-center gap-3">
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