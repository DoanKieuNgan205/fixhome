"use client";

import { ChevronDown, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { useState, type FormEvent } from "react";
import { EMPTY_FILTER, type OrderFilter } from "@/lib/operator/order-types";

const box =
  "h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-[13px] text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15";

// Giá trị (value) là mã gốc của backend, nhãn (label) là tiếng Việt.
// Đối chiếu lại với Swagger rồi thêm/bớt cho khớp.
const STATUS_OPTIONS = [
  { value: "TECHNICIAN_SELECTED", label: "Đã chọn thợ" },
  { value: "TRAVELLING", label: "Thợ đang di chuyển" },
  { value: "ARRIVED", label: "Thợ đã đến" },
  { value: "REPAIRING", label: "Đang sửa" },
  { value: "PENDING_ACCEPTANCE", label: "Chờ khách nghiệm thu" },
  { value: "COMPLETED", label: "Hoàn thành" },
  { value: "NO_TECHNICIAN_FOUND", label: "Không tìm được thợ" },
  { value: "CANCELLED", label: "Đã hủy" },
];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1 text-[11px] font-semibold text-slate-500">
      {label}
      {children}
    </label>
  );
}

// Tham số lọc theo Swagger GET /operator/repair-orders:
// keyword, status, matching_status (do tab ở order-list đặt), ward_code, scheduled_from/to, created_from/to.
export function OrderFilters({
  value,
  onApply,
}: {
  value: OrderFilter;
  onApply: (f: OrderFilter) => void;
}) {
  const [d, setD] = useState<OrderFilter>(value);
  const [open, setOpen] = useState(false);

  const text = (k: keyof OrderFilter) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setD((s) => ({ ...s, [k]: e.target.value }));

  const advancedCount = [d.wardCode, d.scheduledFrom, d.scheduledTo, d.createdFrom, d.createdTo].filter(Boolean).length;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onApply({ ...d, keyword: d.keyword.trim(), wardCode: d.wardCode.trim() });
  };

  return (
    <form onSubmit={submit} className="grid gap-3 p-3.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <label className="flex h-9 min-w-0 flex-1 basis-64 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 transition focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15">
          <Search className="size-4 text-slate-400" aria-hidden />
          <input
            type="search"
            value={d.keyword}
            onChange={text("keyword")}
            placeholder="Tìm theo mã đơn, khách hàng, số điện thoại…"
            className="h-8 w-full min-w-0 bg-transparent text-[13px] outline-none"
          />
        </label>

        <div className="w-48">
          <select
            value={d.status}
            onChange={(e) => setD((s) => ({ ...s, status: e.target.value }))}
            className={box}
          >
            <option value="">Mọi trạng thái đơn</option>
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-semibold text-slate-600 hover:bg-slate-50"
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          Lọc nâng cao
          {advancedCount > 0 && (
            <span className="rounded-full bg-blue-600 px-1.5 text-[11px] leading-5 text-white">{advancedCount}</span>
          )}
          <ChevronDown className={`size-4 transition ${open ? "rotate-180" : ""}`} aria-hidden />
        </button>

        <button type="submit" className="h-9 rounded-lg bg-blue-600 px-4 text-[13px] font-semibold text-white hover:bg-blue-700">
          Tìm kiếm
        </button>
        <button
          type="button"
          onClick={() => { setD(EMPTY_FILTER); onApply(EMPTY_FILTER); }}
          title="Xóa bộ lọc"
          aria-label="Xóa bộ lọc"
          className="inline-flex size-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
        >
          <RotateCcw className="size-4" aria-hidden />
        </button>
      </div>

      {open && (
        <div className="grid gap-2.5 rounded-xl bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Mã phường/xã">
            <input value={d.wardCode} onChange={text("wardCode")} className={box} />
          </Field>
          <Field label="Giờ hẹn từ ngày">
            <input type="date" value={d.scheduledFrom} onChange={text("scheduledFrom")} className={box} />
          </Field>
          <Field label="Giờ hẹn đến ngày">
            <input type="date" value={d.scheduledTo} onChange={text("scheduledTo")} className={box} />
          </Field>
          <Field label="Tạo từ ngày">
            <input type="date" value={d.createdFrom} onChange={text("createdFrom")} className={box} />
          </Field>
          <Field label="Tạo đến ngày">
            <input type="date" value={d.createdTo} onChange={text("createdTo")} className={box} />
          </Field>
        </div>
      )}
    </form>
  );
}