// components/operator/shared/pagination.tsx
"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

function pageList(page: number, pages: number): (number | "…")[] {
  const out: (number | "…")[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) out.push(i);
    else if (out[out.length - 1] !== "…") out.push("…");
  }
  return out;
}

export function Pagination({
  page,
  pages,
  onChange,
  textual = false,
}: {
  page: number;
  pages: number;
  onChange: (p: number) => void;
  /** true: nút chữ "Trang trước / Trang sau" thay cho mũi tên */
  textual?: boolean;
}) {
  const btn = "h-7 min-w-7 rounded-md px-2 text-xs hover:bg-slate-100 disabled:opacity-35 disabled:hover:bg-transparent";
  return (
    <nav aria-label="Phân trang" className="flex items-center gap-1">
      <button type="button" className={btn} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Trang trước">
        {textual ? "Trang trước" : <ChevronLeft className="mx-auto size-4" />}
      </button>
      {pageList(page, pages).map((p, i) =>
        p === "…" ? (
          <span key={`e${i}`} className="px-1 text-slate-400">…</span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            className={`${btn} ${p === page ? "bg-slate-900 font-semibold text-white hover:bg-slate-900" : ""}`}
          >
            {p}
          </button>
        ),
      )}
      <button type="button" className={btn} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Trang sau">
        {textual ? "Trang sau" : <ChevronRight className="mx-auto size-4" />}
      </button>
    </nav>
  );
}