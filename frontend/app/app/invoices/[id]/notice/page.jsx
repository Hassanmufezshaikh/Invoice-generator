import DemandNotice from "@/components/DemandNotice";
import ModuleGate from "@/components/ModuleGate";

export default function DemandNoticePage() {
  return (
    <ModuleGate module="getPaid">
      <DemandNotice />
    </ModuleGate>
  );
}
