import AdminModules from "@/components/AdminModules";
import ModuleGate from "@/components/ModuleGate";

export default function AdminPage() {
  return (
    <ModuleGate module="admin">
      <AdminModules />
    </ModuleGate>
  );
}
