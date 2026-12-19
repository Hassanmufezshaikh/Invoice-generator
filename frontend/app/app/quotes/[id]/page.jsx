import QuoteView from "@/components/paperwork/QuoteView";
import ModuleGate from "@/components/ModuleGate";

export default function QuotePage() {
  return (
    <ModuleGate module="paperwork">
      <QuoteView />
    </ModuleGate>
  );
}
