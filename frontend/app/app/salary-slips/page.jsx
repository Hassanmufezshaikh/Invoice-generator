import { Suspense } from "react";
import SalarySlipList from "@/components/paperwork/SalarySlipList";
import ModuleGate from "@/components/ModuleGate";

export default function SalarySlipsPage() {
  return (
    <ModuleGate module="paperwork">
      <Suspense>
        <SalarySlipList />
      </Suspense>
    </ModuleGate>
  );
}
