import { Suspense } from "react"
import { ReviewDetail } from "@/components/operator/reviews/review-detail"

async function Inner({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ReviewDetail id={id} />
}

export default function ReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Đang tải…</p>}>
      <Inner params={params} />
    </Suspense>
  )
}