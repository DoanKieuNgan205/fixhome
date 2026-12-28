// app/(operator)/operator/complaints/page.tsx
import { Suspense } from "react"
import { connection } from "next/server"
import { PageSkeleton } from "@/components/shared/skeletons"
import { ComplaintListView, type ListQuery } from "@/components/operator/complaints/complaint-list"
import { HotlineComplaint } from "@/components/operator/hotline/hotline-forms"
import { getComplaints, type ComplaintQuery } from "@/lib/operator/complaint-read"
import { ME } from "@/lib/operator/mock-support"
import type { ComplaintTab } from "@/lib/operator/complaint-types"

const PAGE_SIZE = 8
type SP = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ""

export const metadata = { title: "Khiếu nại" }

export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <div className="space-y-5">
      <HotlineComplaint />
      <Suspense fallback={<PageSkeleton stats={0} columns={6} label="Đang tải khiếu nại…" />}>
        <Data searchParams={searchParams} />
      </Suspense>
    </div>
  )
}

async function Data({ searchParams }: { searchParams: Promise<SP> }) {
  await connection()
  const sp = await searchParams
  const tabRaw = one(sp.tab)
  const tab: ComplaintTab = (["new", "mine", "resolved"] as const).includes(tabRaw as ComplaintTab) ? (tabRaw as ComplaintTab) : "new"
  const query: ListQuery = {
    tab, q: one(sp.q).trim(), party: one(sp.party), type: one(sp.type), owner: one(sp.owner),
    page: Math.max(1, Number(one(sp.page)) || 1), pageSize: PAGE_SIZE,
  }
  const data = await getComplaints(query as ComplaintQuery)
  return <ComplaintListView data={data} query={{ ...query, page: Math.min(query.page, data.totalPages) }} meId={ME.id} />
}