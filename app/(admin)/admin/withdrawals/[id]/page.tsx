import { Suspense } from "react"
import { WithdrawalDetail } from "@/components/admin/withdrawals/withdrawal-detail"

async function Inner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <WithdrawalDetail code={decodeURIComponent(id)} />
}

export default function WithdrawalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Đang tải…</p>}>
      <Inner params={params} />
    </Suspense>
  )
}