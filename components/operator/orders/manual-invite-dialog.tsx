// components/operator/orders/manual-invite-dialog.tsx
"use client";

import { Search, Star } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { orderErrorMessage, sendManualInvitation } from "@/lib/operator/order-actions";
import { searchManualTechnicians } from "@/lib/operator/order-read";
import type { TechnicianCandidate } from "@/lib/operator/order-types";
import { Modal } from "@/components/operator/shared/overlay";

export interface InviteTarget {
  id: string;
  code: string;
  address: string;
}

const RADIUS_OPTIONS = [3, 5, 10, 20];
const input = "w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[13px] font-normal outline-none focus:border-blue-500";

const EXPIRED_MSG =
  "Đơn không còn ở trạng thái chờ tìm thợ thủ công, có thể đã hết hạn. Danh sách đang được làm mới.";

function looksExpired(e: unknown) {
  const o = e as { status?: number; code?: string; message?: string } | null;
  const text = `${o?.code ?? ""} ${o?.message ?? ""}`;
  return o?.status === 404 || o?.status === 409 || /NOT_FOUND|CONFLICT|\b404\b|\b409\b/i.test(text);
}

/** Dùng với key={target?.id} ở nơi gọi để state được đặt lại cho mỗi đơn. */
export function ManualInviteDialog({
  target,
  onClose,
  onSent,
  onExpired,
}: {
  target: InviteTarget | null;
  onClose: () => void;
  onSent: (message: string) => void;
  onExpired?: () => void;
}) {
  const [keyword, setKeyword] = useState("");
  const [radius, setRadius] = useState(5);
  const [results, setResults] = useState<TechnicianCandidate[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);

  const orderId = target?.id;

  const handleError = (e: unknown) => {
    if (looksExpired(e)) {
      setExpired(true);
      setError(EXPIRED_MSG);
      onExpired?.();
    } else {
      setError(orderErrorMessage(e));
    }
  };

  const search = async (kw: string, r: number) => {
    if (!orderId) return;
    setSearching(true);
    setError("");
    try {
      const list = await searchManualTechnicians(orderId, { keyword: kw.trim() || undefined, radiusKm: r });
      setResults(list);
      setSelected(null);
    } catch (e) {
      handleError(e);
    } finally {
      setSearching(false);
    }
  };

  // Mở hộp thoại là tìm luôn thợ quanh vị trí khách
  useEffect(() => {
    if (orderId) void search("", radius);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    void search(keyword, radius);
  };

  const send = async () => {
    if (!orderId || !selected) return;
    if (!confirmed) return setError("Hãy xác nhận đã trao đổi với thợ qua điện thoại trước khi gửi lời mời.");
    setSending(true);
    setError("");
    try {
      await sendManualInvitation(orderId, { technicianId: selected, note: note.trim() || undefined });
      const name = results?.find((t) => t.id === selected)?.name ?? "thợ";
      onSent(`Đã gửi lời mời báo giá đơn #${target?.code} tới ${name}`);
    } catch (e) {
      handleError(e);
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal open={!!target} onClose={onClose} title={`Mời thợ thủ công, đơn #${target?.code ?? ""}`}>
      <div className="grid gap-3.5">
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          Địa chỉ khách: <b>{target?.address}</b>. Kết quả tính theo khoảng cách từ vị trí này.
        </p>

        <form onSubmit={submitSearch} className="flex flex-wrap gap-2">
          <label className="flex h-9 min-w-0 flex-1 basis-48 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5">
            <Search className="size-4 text-slate-400" aria-hidden />
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tên hoặc số điện thoại thợ"
              className="h-8 w-full min-w-0 text-[13px] outline-none"
            />
          </label>
          <label className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs">
            Bán kính
            <select value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="bg-white text-[13px] outline-none">
              {RADIUS_OPTIONS.map((r) => <option key={r} value={r}>{r} km</option>)}
            </select>
          </label>
          <button type="submit" disabled={searching || expired} className="h-9 rounded-lg bg-blue-600 px-4 text-[13px] font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
            {searching ? "Đang tìm…" : "Tìm thợ"}
          </button>
        </form>

        <ul className="grid max-h-60 gap-2 overflow-auto" role="radiogroup" aria-label="Danh sách thợ">
          {results && results.length === 0 && !searching && (
            <li className="py-6 text-center text-sm text-slate-500">Không có thợ nào phù hợp. Thử tăng bán kính hoặc đổi từ khóa.</li>
          )}
          {results?.map((t) => (
            <li key={t.id}>
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 ${
                  selected === t.id ? "border-blue-600 bg-blue-50" : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input type="radio" name="tech" checked={selected === t.id} onChange={() => setSelected(t.id)} />
                <div className="min-w-0 flex-1">
                  <b className="text-[13px]">{t.name}</b>
                  <div className="text-[11.5px] text-slate-500">{t.phone}</div>
                </div>
                <div className="text-right text-[11.5px] text-slate-500">
                  {t.distanceKm !== null && <div>{t.distanceKm.toFixed(1)} km</div>}
                  {t.rating !== null && (
                    <div className="inline-flex items-center gap-0.5"><Star className="size-3 fill-amber-400 text-amber-400" />{t.rating}</div>
                  )}
                </div>
              </label>
            </li>
          ))}
        </ul>

        <label className="grid gap-1 text-xs font-semibold text-slate-700">
          Ghi chú gửi kèm lời mời (không bắt buộc)
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className={`${input} resize-y`} />
        </label>

        <label className="flex items-start gap-2 text-xs">
          <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5" />
          Tôi đã trao đổi với thợ qua điện thoại và thợ đồng ý nhận lời mời báo giá.
        </label>

        {error && (
          <p role="alert" className={`rounded-lg px-3 py-2 text-xs ${expired ? "border border-amber-200 bg-amber-50 text-amber-800" : "text-red-600"}`}>
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-200 px-4 py-2 text-[13px] font-semibold hover:bg-slate-50">
            Đóng
          </button>
          <button
            type="button"
            onClick={send}
            disabled={!selected || sending || expired}
            className="rounded-lg bg-orange-500 px-4 py-2 text-[13px] font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
          >
            {sending ? "Đang gửi…" : "Gửi lời mời"}
          </button>
        </div>
      </div>
    </Modal>
  );
}