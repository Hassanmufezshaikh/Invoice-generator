import QuoteEditor from "@/components/paperwork/QuoteEditor";
import ModuleGate from "@/components/ModuleGate";

export default function EditQuotePage() {
  return (
    <ModuleGate module="paperwork">
      <QuoteEditor />
    </ModuleGate>
  );
}
