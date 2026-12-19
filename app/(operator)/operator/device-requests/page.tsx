import { Suspense } from "react"
import { DeviceRequestList } from "@/components/operator/device-requests/device-request-list"

export default function DeviceRequestsPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-slate-100" />}>
      <DeviceRequestList />
    </Suspense>
  )
}