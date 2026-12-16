import { Suspense } from "react"
import { WarrantyDetail } from "@/components/operator/warranty/warranty-detail"

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <WarrantyDetail id={decodeURIComponent(id)} />
}

export default function WarrantyDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-slate-500">Đang tải…</p>}>
      <Detail params={params} />
    </Suspense>
  )
}