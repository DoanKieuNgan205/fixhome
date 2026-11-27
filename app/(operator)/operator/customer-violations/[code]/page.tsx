// app/(operator)/operator/customer-violations/[code]/page.tsx
import { Suspense } from "react"
import { connection } from "next/server"
import { notFound } from "next/navigation"
import { PageSkeleton } from "@/components/shared/skeletons"
import { CustomerViolationForm } from "@/components/operator/customer-violations/customer-violation-form"
import { getCase } from "@/lib/operator/customer-violation-read"

type SP = Record<string, string | string[] | undefined>

export default function Page({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<SP> }) {
  return (
    <Suspense fallback={<PageSkeleton variant="detail" label="Đang tải hồ sơ vi phạm…" />}>
      <Data params={params} searchParams={searchParams} />
    </Suspense>
  )
}

async function Data({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<SP> }) {
  await connection()
  const [{ code }, sp] = await Promise.all([params, searchParams])
  if (!/^VP-\d{4}-\d{4}$/.test(code)) notFound()
  const a = Array.isArray(sp.action) ? sp.action[0] : sp.action
  try {
    const { vcase, now } = await getCase(code)
    return <CustomerViolationForm key={vcase.code + vcase.status} vcase={vcase} now={now} initialAction={a === "ban" ? "ban" : "suspend"} />
  } catch (e) {
    if (e instanceof Error && e.message === "NOT_FOUND") notFound()
    throw e
  }
}