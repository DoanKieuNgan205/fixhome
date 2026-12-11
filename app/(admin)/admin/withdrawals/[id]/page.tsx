import { WithdrawalDetail } from "@/components/admin/withdrawals/withdrawal-detail"

export default async function WithdrawalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <WithdrawalDetail id={decodeURIComponent(id)} />
}