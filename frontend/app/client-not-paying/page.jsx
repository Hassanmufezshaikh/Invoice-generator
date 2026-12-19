import Link from "next/link";
import { notFound } from "next/navigation";
import { getModulesServer } from "@/lib/modulesServer";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LatePaymentCalculator from "@/components/LatePaymentCalculator";
import { blogStyles as s } from "@/assets/dummyStyles";
import { pageOpenGraph } from "@/lib/site";

const TITLE = "Client not paying your invoice? Calculate the interest they owe (MSMED Act)";
const DESCRIPTION =
  "Free calculator for Indian MSMEs: work out the compound interest a late-paying client owes under the MSMED Act (3 × RBI Bank Rate), then send reminders and a demand notice.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/client-not-paying" },
  openGraph: pageOpenGraph({ path: "/client-not-paying", title: TITLE, description: DESCRIPTION }),
};

export default async function ClientNotPayingPage() {
  if (!(await getModulesServer()).getPaid) notFound();
  return (
    <div className={s.page}>
      <Navbar />
      <main className={s.main}>
        <div className={s.container}>
          <nav aria-label="Breadcrumb" className={s.crumbs}>
            <Link href="/" className={s.crumbLink}>Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Client not paying</span>
          </nav>
          <h1 className={s.title}>Client not paying? See what they owe you.</h1>
          <p className={s.lead}>
            If you are a Udyam-registered micro, small or medium enterprise, a buyer who pays late owes you compound interest at three times the RBI Bank Rate, by law. Enter the invoice below.
          </p>

          <div className="mt-8">
            <LatePaymentCalculator />
          </div>

          <section className="mt-12 max-w-[70ch]" aria-labelledby="how-title">
            <h2 id="how-title" className="m-0 font-display font-bold text-2xl">How the interest works</h2>
            <ul className="mt-3 pl-5 text-ink-soft leading-relaxed">
              <li>Payment is due on the date you agreed, but never more than 45 days after the buyer accepted the goods or services (Section 15, MSMED Act 2006).</li>
              <li>With no agreed date, it is due 15 days after acceptance.</li>
              <li>After that, interest compounds monthly at three times the Bank Rate notified by the RBI (Section 16).</li>
              <li>If the buyer still doesn&apos;t pay, micro and small enterprises can file a delayed-payment application on the government&apos;s MSME ODR portal (it replaced MSME Samadhaan for new cases), which can refer the case to the MSE Facilitation Council.</li>
            </ul>
            <p className="mt-4 text-sm text-ink-soft">
              This calculator is a guide, not legal advice. Check your numbers with a lawyer or chartered accountant before you rely on them.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
