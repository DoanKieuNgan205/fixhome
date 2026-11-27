// app/(admin)/admin/areas/page.tsx
import { Suspense } from "react"
import { AreaManager } from "@/components/admin/areas/area-manager"
import { PageSkeleton } from "@/components/shared/skeletons"
import { getAreas, getMissedDemand } from "@/lib/admin/areas-read"
import { getProvinces, type Province } from "@/lib/api/administrative-read"
import type { AreaFilterStatus, MissedRange } from "@/lib/admin/area-types"
import { connection } from "next/server"

type SP = { tab?: string; page?: string; q?: string; city?: string; status?: string; warn?: string; range?: string; mcity?: string; from?: string; to?: string }

const STATUSES: AreaFilterStatus[] = ["on", "no_tech", "off", "scheduled"]
const RANGES: MissedRange[] = ["7", "30", "custom"]
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/
const PAGE_SIZE = 10

async function AreaData({ searchParams }: { searchParams: Promise<SP> }) {
  await connection() 
  const sp = await searchParams
  const tab = sp.tab === "missed" ? "missed" : "list"
  const page = Math.max(1, Number(sp.page) || 1)
  const q = sp.q?.trim() || undefined
  const city = sp.city?.trim() || undefined
  const status = STATUSES.find((s) => s === sp.status)
  const warn = sp.warn === "1"
  const range = RANGES.find((r) => r === sp.range) ?? "7"
  const mcity = sp.mcity?.trim() || undefined
  const from = sp.from && ISO_DAY.test(sp.from) ? sp.from : undefined
  const to = sp.to && ISO_DAY.test(sp.to) ? sp.to : undefined

  try {
    const provinces: Province[] = await getProvinces().catch((e) => {
        console.error("[getProvinces]", e)
        return []
    })
    const [list, missed] = await Promise.all([
      getAreas({ page, pageSize: PAGE_SIZE, q, city, status, warn }),
      getMissedDemand(range, mcity, from, to),
    ])
    return (
      <AreaManager
        tab={tab}
        list={list}
        provinces={provinces}
        missed={missed}
        query={{ q: q ?? "", city: city ?? "", status: status ?? "", warn, page, pageSize: PAGE_SIZE }}
        missedQuery={{ range, city: mcity ?? "", from: from ?? "", to: to ?? "" }}
      />
    )
  } catch (e) {
    const code = e instanceof Error ? e.message : "SERVER"
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-sm text-red-600">
        Không tải được dữ liệu khu vực hoạt động ({code}). Vui lòng thử lại.
      </div>
    )
  }
}

export default function AreasPage({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <Suspense fallback={<PageSkeleton stats={3} columns={7} label="Đang tải khu vực hoạt động…" />}>
      <AreaData searchParams={searchParams} />
    </Suspense>
  )
}