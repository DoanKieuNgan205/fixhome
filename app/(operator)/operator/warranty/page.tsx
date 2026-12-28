import { HotlineWarranty } from "@/components/operator/hotline/hotline-forms"
import { WarrantyList } from "@/components/operator/warranty/warranty-list"

export default function WarrantyPage() {
  return (
    <div className="space-y-5">
      <HotlineWarranty />
      <WarrantyList />
    </div>
  )
}