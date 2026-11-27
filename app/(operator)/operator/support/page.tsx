// app/(operator)/operator/support/page.tsx
import { Suspense } from "react"
import { connection } from "next/server"
import { PageSkeleton } from "@/components/shared/skeletons"
import { TicketListView, type ListQuery } from "@/components/operator/support/ticket-list"
import { getTickets } from "@/lib/operator/support-read"
import { ME } from "@/lib/operator/mock-support"
import type { TicketTab } from "@/lib/operator/support-types"

const PAGE_SIZE = 8
type SP = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ""

export const metadata = { title: "Yêu cầu hỗ trợ" }

export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <Suspense fallback={<PageSkeleton stats={3} columns={5} label="Đang tải yêu cầu hỗ trợ…" />}>
      <Data searchParams={searchParams} />
    </Suspense>
  )
}

async function Data({ searchParams }: { searchParams: Promise<SP> }) {
  await connection()
  const sp = await searchParams
  const tabRaw = one(sp.tab)
  const tab: TicketTab = (["new", "mine", "waiting", "closed"] as const).includes(tabRaw as TicketTab) ? (tabRaw as TicketTab) : "new"
  const query: ListQuery = {
    tab, q: one(sp.q).trim(), sender: one(sp.sender), issue: one(sp.issue), owner: one(sp.owner),
    page: Math.max(1, Number(one(sp.page)) || 1), pageSize: PAGE_SIZE,
  }
  const data = await getTickets(query as Parameters<typeof getTickets>[0])
  return <TicketListView data={data} query={{ ...query, page: Math.min(query.page, data.totalPages) }} meId={ME.id} />
}