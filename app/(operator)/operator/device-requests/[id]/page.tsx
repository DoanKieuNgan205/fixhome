import { Suspense } from "react"
import { DeviceRequestDetail } from "@/components/operator/device-requests/device-request-detail"

async function Body({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <DeviceRequestDetail id={id} />
}

export default function DeviceRequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-slate-100" />}>
      <Body params={params} />
    </Suspense>
  )
}