import { jsonLdString } from "@/lib/site";

// Structured data for search engines and AI assistants (schema.org JSON-LD).
// A server component: the script is in the HTML a crawler receives.
export default function JsonLd({ data }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(data) }} />;
}
