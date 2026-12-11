// components/operator/orders/order-notes.tsx
"use client";

import { useState, type FormEvent } from "react";
import { addOrderNote, orderErrorMessage } from "@/lib/operator/order-actions";
import { listOrderNotes } from "@/lib/operator/order-read";
import { fmtDateTime } from "@/lib/operator/order-types";
import { useAsync } from "@/components/operator/shared/use-async";
import { Pagination } from "@/components/operator/shared/pagination";
import { Card } from "./order-ui";

const SIZE = 20;

export function OrderNotesTab({ orderId }: { orderId: string }) {
  const [page, setPage] = useState(1);
  const { data, error, loading, reload } = useAsync(
    (s) => listOrderNotes(orderId, { page, size: SIZE }, s),
    [orderId, page],
  );
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const notes = data?.items ?? [];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const text = content.trim();
    if (!text) return setFormError("Nhập nội dung ghi chú.");
    setSaving(true);
    setFormError("");
    try {
      await addOrderNote(orderId, text);
      setContent("");
      // Ghi chú mới nhất nằm ở trang 1
      if (page !== 1) setPage(1);
      else reload();
    } catch (err) {
      setFormError(orderErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="grid gap-4 p-4">
      <h3 className="text-sm font-bold">Ghi chú nội bộ</h3>

      <form onSubmit={submit} className="grid gap-2">
        <label className="grid gap-1 text-xs font-semibold text-slate-700">
          Thêm ghi chú
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={3}
            placeholder="Ghi chú chỉ nhân viên vận hành nhìn thấy, khách và thợ không thấy"
            className="w-full resize-y rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[13px] font-normal"
          />
        </label>
        {formError && <p className="text-xs text-red-600">{formError}</p>}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-4 py-2 text-[13px] font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? "Đang lưu…" : "Thêm ghi chú"}
          </button>
        </div>
      </form>

      {loading && !data && <p className="py-4 text-center text-slate-500">Đang tải ghi chú…</p>}
      {error && (
        <p className="py-4 text-center text-red-600">
          {error}{" "}
          <button type="button" onClick={reload} className="font-semibold underline">Thử lại</button>
        </p>
      )}
      {data && notes.length === 0 && <p className="py-4 text-center text-slate-500">Chưa có ghi chú nào cho đơn này.</p>}
      <ul className="grid gap-3">
        {notes.map((n) => (
          <li key={n.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="mb-1 flex flex-wrap justify-between gap-2 text-[11.5px] text-slate-500">
              <b className="text-slate-700">{n.author}</b>
              <time>{fmtDateTime(n.createdAt)}</time>
            </div>
            <p className="whitespace-pre-wrap text-[13px]">{n.content}</p>
          </li>
        ))}
      </ul>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between text-[11.5px] text-slate-500">
          <span>Tổng cộng {data.total} ghi chú</span>
          <Pagination page={page} pages={data.totalPages} onChange={setPage} />
        </div>
      )}
    </Card>
  );
}