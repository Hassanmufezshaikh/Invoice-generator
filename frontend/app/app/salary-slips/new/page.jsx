import { Suspense } from "react";
import SalarySlipEditor from "@/components/paperwork/SalarySlipEditor";
import ModuleGate from "@/components/ModuleGate";

export default function NewSalarySlipPage() {
  return (
    <ModuleGate module="paperwork">
      <Suspense>
        <SalarySlipEditor />
      </Suspense>
    </ModuleGate>
  );
}
