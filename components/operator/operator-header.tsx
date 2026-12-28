"use client"

import { usePathname } from "next/navigation"
import { operatorMenu } from "@/lib/operator/menu"
import { NotificationsBell } from "@/components/shared/notifications-bell"

type Item = { title?: string; label?: string; href?: string; children?: Item[] }

function flatten(items: Item[]): Item[] {
  return items.flatMap((i) => [i, ...(i.children ? flatten(i.children) : [])])
}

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
      <NotificationsBell />
    </header>
  )
}