import QuoteEditor from "@/components/paperwork/QuoteEditor";
import ModuleGate from "@/components/ModuleGate";

export default function NewQuotePage() {
  return (
    <ModuleGate module="paperwork">
      <QuoteEditor />
    </ModuleGate>
  );
}
