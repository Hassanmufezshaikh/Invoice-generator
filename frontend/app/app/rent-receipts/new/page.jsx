import RentReceiptForm from "@/components/paperwork/RentReceiptForm";
import ModuleGate from "@/components/ModuleGate";

export default function NewRentReceiptsPage() {
  return (
    <ModuleGate module="paperwork">
      <RentReceiptForm mode="app" />
    </ModuleGate>
  );
}
