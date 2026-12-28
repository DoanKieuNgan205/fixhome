import { Suspense } from "react"
import { connection } from "next/server"
import { TechnicianManager } from "@/components/admin/technicians/technician-manager"
import { PageSkeleton } from "@/components/shared/skeletons"
import { getTechnicians, getTechnicianStats, type TechStatus } from "@/lib/api/technicians-read"
import { backendGet } from "@/lib/api/backend-get"

type SP = { page?: string; size?: string; q?: string; tab?: string }

const PAGE_SIZES = [10, 20, 50]

async function TechnicianData({ searchParams }: { searchParams: Promise<SP> }) {
  await connection()
  const sp = await searchParams
  const page = Math.max(1, Number(sp.page) || 1)
  const pageSize = PAGE_SIZES.includes(Number(sp.size)) ? Number(sp.size) : 10
  const status: TechStatus | undefined =
    sp.tab === "active" || sp.tab === "locked" ? sp.tab : undefined
  const q = sp.q?.trim() || undefined

  try {
    const [list, stats] = await Promise.all([
      getTechnicians({ page, pageSize, q, status }),
      getTechnicianStats(),
    ])
    if (list.items.length) {
      const qs = new URLSearchParams({ start: "2020-01-01T00:00:00Z", end: new Date().toISOString() })
      list.items.forEach((t) => qs.append("ids", t.id))
      const ratings = await backendGet<{ technicianId: number; count: number; average: number }[]>(
        `/admin/technician-metrics/ratings?${qs}`,
      ).catch(() => [])
      list.items = list.items.map((t) => {
        const r = ratings.find((x) => String(x.technicianId) === t.id)
        return r ? { ...t, reviews: r.count, rating: r.count ? r.average : null } : t
      })
    }
    return (
      <TechnicianManager
        list={list}
        stats={stats}
        query={{ tab: status ?? "all", q: q ?? "", page, pageSize }}
      />
    )
  } catch (e) {
    const code = e instanceof Error ? e.message : "SERVER"
    return (
      <div className="rounded-xl border border-red-100 bg-red-50 p-5 text-sm text-red-600">
        Không tải được danh sách kỹ thuật viên ({code}). Vui lòng thử lại.
      </div>
    )
  }
}

export default function TechniciansPage({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <Suspense fallback={<PageSkeleton stats={3} columns={8} label="Đang tải danh sách kỹ thuật viên…" />}>
      <TechnicianData searchParams={searchParams} />
    </Suspense>
  )
}