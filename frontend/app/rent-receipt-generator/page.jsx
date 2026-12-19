import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RentReceiptForm from "@/components/paperwork/RentReceiptForm";
import { blogStyles as s } from "@/assets/dummyStyles";
import { pageOpenGraph } from "@/lib/site";
import { getModulesServer } from "@/lib/modulesServer";

const TITLE = "Free rent receipt generator with landlord PAN and signature";
const DESCRIPTION =
  "Make monthly rent receipts for your HRA claim in a minute: landlord's name, address, PAN and signature, up to 12 months at once. Free, no sign-up, print or save as PDF.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/rent-receipt-generator" },
  openGraph: pageOpenGraph({ path: "/rent-receipt-generator", title: TITLE, description: DESCRIPTION }),
};

export default async function RentReceiptGeneratorPage() {
  if (!(await getModulesServer()).paperwork) notFound();
  return (
    <div className={s.page}>
      <div className="no-print"><Navbar /></div>
      <main className={s.main}>
        <div className="max-w-[1200px] mx-auto">
          <nav aria-label="Breadcrumb" className={`${s.crumbs} no-print`}>
            <Link href="/" className={s.crumbLink}>Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Rent receipt generator</span>
          </nav>
          <div className="no-print">
            <h1 className={s.title}>Rent receipts for your HRA claim</h1>
            <p className={s.lead}>
              Fill in the tenant, landlord and rent once and get a receipt for every month, with the landlord&apos;s PAN and signature. Free, and nothing leaves your browser.
            </p>
          </div>

          <div className="mt-8">
            <RentReceiptForm mode="public" />
          </div>

          <section className="no-print mt-12 max-w-[70ch]" aria-labelledby="rr-know">
            <h2 id="rr-know" className="m-0 font-display font-bold text-2xl">Good to know</h2>
            <ul className="mt-3 pl-5 text-ink-soft leading-relaxed">
              <li>If you pay more than ₹1 lakh in rent a year, your employer will usually ask for the landlord&apos;s PAN before allowing the HRA exemption (CBDT circulars). Without a PAN, a signed declaration from the landlord with their name and address is generally accepted instead.</li>
              <li>For rent paid in cash above ₹5,000, a ₹1 revenue stamp signed across by the landlord is commonly expected. The receipt shows a box for it. Stamp rules can differ by state.</li>
              <li>Receipts paid by UPI, bank transfer or cheque are easier to back up: keep the transaction record with them.</li>
            </ul>
            <p className="mt-4 text-sm text-ink-soft">
              This tool is a guide, not tax advice. Your employer or a chartered accountant has the final word on what they accept.
            </p>
          </section>
        </div>
      </main>
      <div className="no-print"><Footer /></div>
    </div>
  );
}
