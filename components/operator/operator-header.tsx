"use client"

import { usePathname } from "next/navigation"
import { Bell, RefreshCw } from "lucide-react"
import { LangToggle } from "@/components/shared/lang-toggle"
import { operatorMenu } from "@/lib/operator/menu"

type Item = { title?: string; label?: string; href?: string; children?: Item[] }

// Trải phẳng menu cấp 1 + các mục con để tìm tiêu đề theo đường dẫn
function flatten(items: Item[]): Item[] {
  return items.flatMap((i) => [i, ...(i.children ? flatten(i.children) : [])])
}
//const ITEMS = flatten(operatorMenu as unknown as Item[])
const ITEMS = flatten(operatorMenu as unknown as Item[]).reverse()
function titleOf(pathname: string): string | undefined {
  const match = ITEMS
    .filter((i) => i.href && (pathname === i.href || pathname.startsWith(`${i.href}/`)))
    .sort((a, b) => (b.href?.length ?? 0) - (a.href?.length ?? 0))[0]
  return match?.title ?? match?.label
}

export function OperatorHeader() {
  const pathname = usePathname()
  const title = titleOf(pathname) ?? "Điều phối"

  return (
    <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-line bg-white px-6">
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      <div className="flex items-center gap-2.5">
        <button
          className="rounded-lg border border-line p-2 text-muted transition hover:bg-field"
          aria-label="Làm mới"
        >
          <RefreshCw className="size-4" />
        </button>
        <button
          className="relative rounded-lg border border-line p-2 text-muted transition hover:bg-field"
          aria-label="Thông báo"
        >
          <Bell className="size-4" />
          <span className="absolute -right-1 -top-1 rounded-full bg-cta px-1 text-[10px] font-semibold text-white">
            4
          </span>
        </button>
        <LangToggle />
      </div>
    </header>
  )
}