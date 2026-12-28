import { Suspense } from "react"
import Link from "next/link"
import { connection } from "next/server"
import { DebtTable } from "@/components/admin/debts/debt-table"
import { getTechnicians } from "@/lib/api/technicians-read"

type SP = { page?: string; q?: string }

const PAGE_SIZE = 10

async function DebtData({ searchParams }: { searchParams: Promise<SP> }) {
  await connection()
  const sp = await searchParams
  const page = Math.max(1, Number(sp.page) || 1)
  const q = sp.q?.trim() || undefined

  let list: Awaited<ReturnType<typeof getTechnicians>>
  try {
    list = await getTechnicians({ page, pageSize: PAGE_SIZE, q })
  } catch (e) {
    const code = e instanceof Error ? e.message : "SERVER"
    return <p className="text-sm text-red-600">Không tải được danh sách kỹ thuật viên ({code}).</p>
  }

  // Kiểm tra 2 tên trường id, name theo toTechnician()
  const technicians = list.items.map((t) => ({ id: Number(t.id), name: t.name }))
  const totalPages = Math.max(1, Math.ceil(list.total_items / PAGE_SIZE))
  const href = (p: number) => `/admin/debts?${new URLSearchParams({ page: String(p), ...(q ? { q } : {}) })}`

  return (
    <>
      <DebtTable key={`${page}-${q ?? ""}`} technicians={technicians} />
      <div className="flex items-center justify-end gap-3 text-sm">
        {page > 1 && <Link href={href(page - 1)}>Trước</Link>}
        <span>{page}/{totalPages}</span>
        {page < totalPages && <Link href={href(page + 1)}>Sau</Link>}
      </div>
    </>
  )
}

export default function AdminDebtsPage({ searchParams }: { searchParams: Promise<SP> }) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-ink">Công nợ KTV</h2>
      <form action="/admin/debts" className="flex gap-2">
        <input name="q" placeholder="Tìm kỹ thuật viên" className="rounded-lg border border-line bg-white px-3 py-2 text-sm" />
        <button className="rounded-lg bg-cta px-4 py-2 text-sm font-semibold text-white">Tìm</button>
      </form>
      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-field" />}>
        <DebtData searchParams={searchParams} />
      </Suspense>
    </div>
  )
}