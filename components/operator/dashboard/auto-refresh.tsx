"use client"

import { useEffect, useTransition } from "react"
import { useRouter } from "next/navigation"
import { RefreshCw } from "lucide-react"

export function AutoRefresh({ seconds = 60 }: { seconds?: number }) {
  const router = useRouter()
  const [pending, start] = useTransition()

  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") start(() => router.refresh())
    }, seconds * 1000)
    return () => clearInterval(id)
  }, [router, seconds])

  return (
    <button
      type="button" aria-label="Làm mới" title="Làm mới"
      onClick={() => start(() => router.refresh())}
      className="grid size-7 place-items-center rounded-md text-muted transition hover:bg-field hover:text-ink"
    >
      <RefreshCw className={`size-3.5 ${pending ? "animate-spin" : ""}`} />
    </button>
  )
}