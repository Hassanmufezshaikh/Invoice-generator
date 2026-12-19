import SamadhaanPack from "@/components/SamadhaanPack";
import ModuleGate from "@/components/ModuleGate";

export default function SamadhaanPackPage() {
  return (
    <ModuleGate module="getPaid">
      <SamadhaanPack />
    </ModuleGate>
  );
}
