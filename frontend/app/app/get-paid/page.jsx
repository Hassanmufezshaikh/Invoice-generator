import GetPaid from "@/components/GetPaid";
import ModuleGate from "@/components/ModuleGate";

export default function GetPaidPage() {
  return (
    <ModuleGate module="getPaid">
      <GetPaid />
    </ModuleGate>
  );
}
