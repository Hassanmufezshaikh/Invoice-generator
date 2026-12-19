import QuoteList from "@/components/paperwork/QuoteList";
import ModuleGate from "@/components/ModuleGate";

export default function QuotesPage() {
  return (
    <ModuleGate module="paperwork">
      <QuoteList />
    </ModuleGate>
  );
}
