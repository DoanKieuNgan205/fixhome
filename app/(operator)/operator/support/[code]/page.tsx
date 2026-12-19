// app/(operator)/operator/support/[code]/page.tsx
import { Suspense } from "react"
import { connection } from "next/server"
import { notFound } from "next/navigation"
import { PageSkeleton } from "@/components/shared/skeletons"
import { TicketDetail } from "@/components/operator/support/ticket-detail"
import { getTicket } from "@/lib/operator/support-read"
import { ME } from "@/lib/operator/mock-support"

export default function Page({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton variant="detail" label="Đang tải yêu cầu…" />}>
      <Data params={params} />
    </Suspense>
  )
}

async function Data({ params }: { params: Promise<{ code: string }> }) {
  await connection()
  const { code } = await params
  if (!/^YC-\d{4}-\d{4}$/.test(code)) notFound()
  try {
    const { ticket, now } = await getTicket(code)
    return <TicketDetail ticket={ticket} now={now} meId={ME.id} />
  } catch (e) {
    if (e instanceof Error && e.message === "NOT_FOUND") notFound()
    throw e
  }
}