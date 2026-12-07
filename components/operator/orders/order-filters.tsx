// components/operator/orders/order-filters.tsx
"use client";

import { Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { OrderFilter } from "@/lib/operator/order-read";
import { AREAS, DAY_LABEL, STATUS_LABEL, type Area, type OrderDay, type OrderStatus } from "@/lib/operator/order-types";

const box = "flex h-9 min-w-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5";
const sel = "h-8 cursor-pointer bg-white text-[13px] outline-none";

export function OrderFilters({
  value,
  onApply,
}: {
  value: OrderFilter;
  onApply: (f: OrderFilter) => void;
}) {
  const [draft, setDraft] = useState(value);
  const set = <K extends keyof OrderFilter>(k: K, v: OrderFilter[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onApply(draft);
  };

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2.5 p-3.5">
      <label className={`${box} flex-1 basis-64`}>
        <Search className="size-4 text-slate-400" aria-hidden />
        <input
          type="search"
          value={draft.q}
          onChange={(e) => set("q", e.target.value)}
          placeholder="Tìm kiếm theo mã đơn, khách hàng, dịch vụ…"
          className="h-8 w-full min-w-0 text-[13px] outline-none"
        />
      </label>

      <label className={box}>
        <select aria-label="Ngày hẹn" className={sel} value={draft.day} onChange={(e) => set("day", e.target.value as OrderDay | "all")}>
          <option value="all">Tất cả ngày</option>
          {(Object.keys(DAY_LABEL) as OrderDay[]).map((d) => (
            <option key={d} value={d}>{DAY_LABEL[d]}</option>
          ))}
        </select>
      </label>

      <label className={box}>
        <select aria-label="Khu vực" className={sel} value={draft.area} onChange={(e) => set("area", e.target.value as Area | "all")}>
          <option value="all">Tất cả khu vực</option>
          {AREAS.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </label>

      <label className={box}>
        <select aria-label="Trạng thái" className={sel} value={draft.status} onChange={(e) => set("status", e.target.value as OrderStatus | "all")}>
          <option value="all">Mọi trạng thái</option>
          {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((s) => (
            <option key={s} value={s}>{STATUS_LABEL[s]}</option>
          ))}
        </select>
      </label>

      <button type="submit" className="h-9 rounded-lg bg-blue-600 px-4 text-[13px] font-semibold text-white hover:bg-blue-700">
        Áp dụng
      </button>
    </form>
  );
}