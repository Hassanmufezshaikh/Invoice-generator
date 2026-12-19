import RentReceiptList from "@/components/paperwork/RentReceiptList";
import ModuleGate from "@/components/ModuleGate";

export default function RentReceiptsPage() {
  return (
    <ModuleGate module="paperwork">
      <RentReceiptList />
    </ModuleGate>
  );
}
