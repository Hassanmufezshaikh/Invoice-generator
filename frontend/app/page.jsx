import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import Features from "@/components/Features";
import Pricing from "@/components/Pricing";
import Faq from "@/components/Faq";
import Footer from "@/components/Footer";
import JsonLd from "@/components/seo/JsonLd";
import { homeGraph } from "@/lib/structuredData";

// A server component, so the page's metadata and JSON-LD are in the first
// HTML response. The interactive sections are client components themselves.
export const metadata = {
  alternates: { canonical: "/" },
};

export default function Home() {
  return (
    <div className="min-h-screen bg-desk">
      <JsonLd data={homeGraph()} />
      <Navbar />
      <main>
        <Hero />
        <Features />
        <Pricing />
        <Faq />
      </main>
      <Footer />
    </div>
  );
}
