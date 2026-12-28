"use client"

import { LangToggle } from "@/components/shared/lang-toggle"
import { useT } from "@/lib/i18n/language-provider"

export function LanguageSettings() {
  const { lang } = useT()
  const en = lang === "en"

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold text-ink">{en ? "Settings" : "Cài đặt"}</h1>
      <section className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div>
          <h2 className="text-sm font-semibold text-ink">{en ? "Language" : "Ngôn ngữ"}</h2>
          <p className="mt-1 text-xs text-muted">
            {en ? "Choose the display language." : "Chọn ngôn ngữ hiển thị."}
          </p>
        </div>
        <LangToggle />
      </section>
    </div>
  )
}