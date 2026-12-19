/*import { CreateOrderWizard } from "@/components/operator/create-order/create-order-wizard"

export default function CreateOrderPage() {
  return <CreateOrderWizard />
}*/

import { CreateOrderWizard } from "@/components/operator/create-order/create-order-wizard"

export default async function CreateOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const { new: nonce } = await searchParams
  return <CreateOrderWizard key={nonce ?? "init"} />
}