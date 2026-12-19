// app/(operator)/operator/complaints/[code]/page.tsx
import { Suspense } from "react"
import { connection } from "next/server"
import { notFound } from "next/navigation"
import { PageSkeleton } from "@/components/shared/skeletons"
import { ComplaintDetail } from "@/components/operator/complaints/complaint-detail"
import { getComplaint } from "@/lib/operator/complaint-read"
import { ME } from "@/lib/operator/mock-support"

export default function Page({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton variant="detail" label="Đang tải khiếu nại…" />}>
      <Data params={params} />
    </Suspense>
  )
}

async function Data({ params }: { params: Promise<{ code: string }> }) {
  await connection()
  const { code } = await params
  if (!/^KN-\d{4}-\d{4}$/.test(code)) notFound()
  try {
    const { complaint, now } = await getComplaint(code)
    return <ComplaintDetail complaint={complaint} now={now} meId={ME.id} />
  } catch (e) {
    if (e instanceof Error && e.message === "NOT_FOUND") notFound()
    throw e
  }
}