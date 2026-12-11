"use client"

import { Check, Paperclip, X } from "lucide-react"
import { PRIORITIES, SYMPTOMS } from "@/lib/operator/mock-create-order"
import type { OrderDraft } from "@/lib/operator/create-order-payload"

type Props = {
  draft: OrderDraft
  patch: (p: Partial<OrderDraft>) => void
  onChangeService: () => void
}

export function StepIssue({ draft, patch, onChangeService }: Props) {
  const toggleSymptom = (s: string) =>
    patch({ symptoms: draft.symptoms.includes(s) ? draft.symptoms.filter((x) => x !== s) : [...draft.symptoms, s] })

  function addFiles(files: FileList | null) {
    if (!files) return
    // TODO: tải tệp lên (app/api/media/upload-intents) để lấy media_ids, hiện chỉ lưu tên tệp
    const names = Array.from(files).map((f) => f.name)
    patch({ attachments: [...draft.attachments, ...names].slice(0, 6) })
  }

  return (
    <section className="space-y-5 rounded-xl border border-line bg-white p-5 shadow-sm">
      <div className="rounded-xl bg-blue-50/60 p-4">
        <h2 className="flex items-center gap-2 text-sm font-bold text-ink">
          <span className="flex size-6 items-center justify-center rounded-md bg-cta text-xs text-white">2</span>
          Mô tả sự cố & Tình trạng thiết bị
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-body">
          Thiết bị đã chọn:
          <span className="rounded-full bg-cta px-3 py-1 font-semibold text-white">{draft.deviceTypeName ?? "—"}</span>
          {draft.categoryName && <span className="text-muted">({draft.categoryName})</span>}
          <button type="button" onClick={onChangeService} className="font-semibold text-cta hover:underline">
            Thay đổi
          </button>
        </div>
      </div>

      <div>
        <h3 className="text-xs font-semibold text-ink">Triệu chứng phát sinh (Chọn một hoặc nhiều):</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {SYMPTOMS.map((s) => {
            const on = draft.symptoms.includes(s)
            return (
              <button
                key={s}
                type="button"
                onClick={() => toggleSymptom(s)}
                aria-pressed={on}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                  on ? "border-orange-200 bg-orange-50 text-orange-700" : "border-blue-100 bg-blue-50/60 text-blue-700 hover:bg-blue-50"
                }`}
              >
                {on && <Check className="size-3" />} {s}
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="desc" className="text-xs font-semibold text-ink">
            Mô tả chi tiết triệu chứng của khách hàng <span className="text-red-500">*</span>
          </label>
          <span className="text-[11px] text-muted">{draft.description.length} / 500 ký tự</span>
        </div>
        <textarea
          id="desc"
          value={draft.description}
          onChange={(e) => patch({ description: e.target.value })}
          rows={4}
          maxLength={500}
          placeholder="Ví dụ: Máy lạnh bật 30 phút nhưng chỉ thổi gió thường, không có hơi lạnh..."
          className="mt-1.5 w-full resize-none rounded-lg border border-line p-3 text-sm text-ink outline-none focus:border-cta focus:ring-2 focus:ring-cta/15"
        />
        {draft.description.trim().length > 0 && draft.description.trim().length < 10 && (
          <p className="mt-1 text-[11px] text-red-500">Vui lòng mô tả ít nhất 10 ký tự</p>
        )}
      </div>

      <div>
        <h3 className="text-xs font-semibold text-ink">Hình ảnh / Video thực tế khách gửi qua Zalo</h3>
        <div className="mt-2 flex flex-wrap gap-3">
          {draft.attachments.map((name, i) => (
            <span
              key={`${name}-${i}`}
              className="flex max-w-[200px] items-center gap-2 rounded-lg border border-line bg-field px-3 py-2 text-[11px] text-body"
            >
              <span className="truncate">{name}</span>
              <button
                type="button"
                aria-label={`Xóa ${name}`}
                onClick={() => patch({ attachments: draft.attachments.filter((_, j) => j !== i) })}
              >
                <X className="size-3.5 text-muted hover:text-ink" />
              </button>
            </span>
          ))}
          <label className="flex min-h-[64px] min-w-[220px] flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-blue-200 bg-blue-50/50 p-3 text-xs font-semibold text-blue-600 hover:bg-blue-50">
            <span className="flex items-center gap-1.5"><Paperclip className="size-3.5" /> Thêm tệp đính kèm (Zalo / SMS)</span>
            <span className="text-[10px] font-normal text-muted">Hỗ trợ JPG, PNG, MP4 (Tối đa 25MB)</span>
            <input type="file" multiple accept="image/*,video/mp4" className="hidden" onChange={(e) => addFiles(e.target.files)} />
          </label>
        </div>
        {draft.attachments.length > 0 && (
          <p className="mt-1.5 text-[11px] text-amber-600">Tệp đính kèm chưa được tải lên hệ thống, tạm thời chưa gửi kèm đơn.</p>
        )}
      </div>

      <div>
        <h3 className="text-xs font-semibold text-ink">Mức độ ưu tiên xử lý:</h3>
        <div className="mt-2 inline-flex flex-wrap gap-2 rounded-xl bg-blue-50/60 p-2">
          {PRIORITIES.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => patch({ priority: p.key })}
              aria-pressed={draft.priority === p.key}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold ${
                draft.priority === p.key
                  ? p.key === "urgent" ? "bg-red-500 text-white" : "bg-cta text-white"
                  : "bg-white text-body hover:bg-field"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}