// app/(operator)/operator/customers/page.tsx
import { Suspense } from "react"
import { PageSkeleton } from "@/components/shared/skeletons"
import { CustomerManager, type ListQuery } from "@/components/operator/customers/customer-manager"
import { getCustomer, getCustomers, type CustomerQuery } from "@/lib/operator/customer-read"
import type { CustTab } from "@/lib/operator/customer-types"

const PAGE_SIZE = 8
type SP = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ""

export const metadata = { title: "Hồ sơ khách hàng" }

export default function Page({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <Suspense fallback={<PageSkeleton stats={3} columns={5} label="Đang tải hồ sơ khách hàng…" />}>
      <Data searchParams={searchParams} />
    </Suspense>
  )
}

async function Data({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const tabRaw = one(sp.tab)
  const tab: CustTab = (["all", "active", "locked", "vip"] as const).includes(tabRaw as CustTab) ? (tabRaw as CustTab) : "all"
  const query: ListQuery = {
    tab, q: one(sp.q).trim(), city: one(sp.city), tier: one(sp.tier), status: one(sp.status),
    page: Math.max(1, Number(one(sp.page)) || 1), pageSize: PAGE_SIZE,
  }
  const data = await getCustomers(query as CustomerQuery)
  const view = one(sp.view)
  const detail = /^KH-\d+$/.test(view) ? await getCustomer(view) : null
  return <CustomerManager data={data} query={{ ...query, page: Math.min(query.page, data.totalPages) }} detail={detail} />
}