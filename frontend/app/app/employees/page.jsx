import { Suspense } from "react";
import Employees from "@/components/paperwork/Employees";
import ModuleGate from "@/components/ModuleGate";

export default function EmployeesPage() {
  return (
    <ModuleGate module="paperwork">
      <Suspense>
        <Employees />
      </Suspense>
    </ModuleGate>
  );
}
