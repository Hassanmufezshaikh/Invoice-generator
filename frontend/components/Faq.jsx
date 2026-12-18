import { ChevronDown } from "lucide-react";
import { faqStyles as s } from "@/assets/dummyStyles";
import { FAQ } from "@/lib/faq";

// Landing page questions. Native <details>, so it works without JavaScript and
// every answer is in the HTML that search engines read.
export default function Faq() {
  return (
    <section id="faq" className={s.section} aria-labelledby="faq-title">
      <div className={s.container}>
        <h2 id="faq-title" className={s.title}>Questions people ask</h2>
        <p className={s.lead}>Short answers about pricing, the AI, and getting your invoices paid.</p>
        <div className={s.list}>
          {FAQ.map((item) => (
            <details key={item.q} className={s.item}>
              <summary className={s.question}>
                <h3 className={s.questionText}>{item.q}</h3>
                <ChevronDown className={s.chevron} aria-hidden="true" />
              </summary>
              <p className={s.answer}>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
