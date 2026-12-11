// components/operator/orders/order-filters.tsx
"use client";

import { Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { OrderFilter } from "@/lib/operator/order-types";

const box = "h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-[13px] outline-none focus:border-blue-500";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1 text-[11px] font-semibold text-slate-500">
      {label}
      {children}
    </label>
  );
}

// Tham số lọc theo Swagger GET /operator/repair-orders:
// keyword, status, matching_status, ward_code, scheduled_from/to, created_from/to.
// (category_id, device_type_id, customer_id, technician_id, requested_time_type: chưa đưa lên giao diện vì cần danh mục/tra cứu.)
// Ô "Trạng thái" nhập mã gốc của backend; khi có danh sách giá trị chuẩn sẽ đổi thành ô chọn.
export function OrderFilters({
  value,
  onApply,
}: {
  value: OrderFilter;
  onApply: (f: OrderFilter) => void;
}) {
  const [d, setD] = useState<OrderFilter>(value);
  const set = (k: keyof OrderFilter) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setD((s) => ({ ...s, [k]: e.target.value }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onApply({ ...d, keyword: d.keyword.trim(), status: d.status.trim(), matchingStatus: d.matchingStatus.trim(), wardCode: d.wardCode.trim() });
  };

  return (
    <form onSubmit={submit} className="grid gap-3 p-3.5">
      <div className="flex flex-wrap items-center gap-2.5">
        <label className="flex h-9 min-w-0 flex-1 basis-64 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5">
          <Search className="size-4 text-slate-400" aria-hidden />
          <input
            type="search"
            value={d.keyword}
            onChange={set("keyword")}
            placeholder="Tìm theo mã đơn, khách hàng, số điện thoại…"
            className="h-8 w-full min-w-0 text-[13px] outline-none"
          />
        </label>
        <button type="submit" className="h-9 rounded-lg bg-blue-600 px-4 text-[13px] font-semibold text-white hover:bg-blue-700">
          Tìm kiếm
        </button>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Trạng thái (mã backend)">
          <input value={d.status} onChange={set("status")} className={box} />
        </Field>
        <Field label="Trạng thái tìm thợ (mã backend)">
          <input value={d.matchingStatus} onChange={set("matchingStatus")} className={box} />
        </Field>
        <Field label="Mã phường/xã">
          <input value={d.wardCode} onChange={set("wardCode")} className={box} />
        </Field>
        <span className="hidden lg:block" />
        <Field label="Giờ hẹn từ ngày">
          <input type="date" value={d.scheduledFrom} onChange={set("scheduledFrom")} className={box} />
        </Field>
        <Field label="Giờ hẹn đến ngày">
          <input type="date" value={d.scheduledTo} onChange={set("scheduledTo")} className={box} />
        </Field>
        <Field label="Tạo từ ngày">
          <input type="date" value={d.createdFrom} onChange={set("createdFrom")} className={box} />
        </Field>
        <Field label="Tạo đến ngày">
          <input type="date" value={d.createdTo} onChange={set("createdTo")} className={box} />
        </Field>
      </div>
    </form>
  );
}