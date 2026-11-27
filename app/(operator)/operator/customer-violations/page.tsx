// app/(operator)/operator/customer-violations/page.tsx
import { Suspense } from "react"
import { connection } from "next/server"
import { PageSkeleton } from "@/components/shared/skeletons"
import { CustomerViolationList, type ListQuery } from "@/components/operator/customer-violations/customer-violation-list"
import { getCases, type CaseQuery } from "@/lib/operator/customer-violation-read"

const PAGE_SIZE = 8
type SP = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ""

export const metadata = { title: "Tài khoản khách vi phạm" }

export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <Suspense fallback={<PageSkeleton stats={3} columns={5} label="Đang tải hồ sơ vi phạm…" />}>
      <Data searchParams={searchParams} />
    </Suspense>
  )
}

async function Data({ searchParams }: { searchParams: Promise<SP> }) {
  await connection()
  const sp = await searchParams
  const query: ListQuery = {
    tab: one(sp.tab) === "resolved" ? "resolved" : "pending", q: one(sp.q).trim(), type: one(sp.type), source: one(sp.source),
    page: Math.max(1, Number(one(sp.page)) || 1), pageSize: PAGE_SIZE,
  }
  const data = await getCases(query as CaseQuery)
  return <CustomerViolationList data={data} query={{ ...query, page: Math.min(query.page, data.totalPages) }} />
}