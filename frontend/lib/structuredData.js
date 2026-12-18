import { SITE_DESCRIPTION, SITE_NAME, absoluteUrl } from "@/lib/site";
import { FAQ } from "@/lib/faq";
import { postPath } from "@/lib/blog";

// schema.org objects for the JSON-LD on each page. Rendered with <JsonLd>.
const ORG_ID = absoluteUrl("/#organization");
const SITE_ID = absoluteUrl("/#website");

export function organization() {
  return {
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE_NAME,
    url: absoluteUrl("/"),
    logo: absoluteUrl("/logo.png"),
  };
}

export function homeGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      organization(),
      {
        "@type": "WebSite",
        "@id": SITE_ID,
        url: absoluteUrl("/"),
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        publisher: { "@id": ORG_ID },
        inLanguage: "en",
      },
      {
        "@type": "SoftwareApplication",
        name: SITE_NAME,
        url: absoluteUrl("/"),
        applicationCategory: "BusinessApplication",
        applicationSubCategory: "Invoicing",
        operatingSystem: "Web browser",
        description: SITE_DESCRIPTION,
        publisher: { "@id": ORG_ID },
        offers: [
          { "@type": "Offer", name: "Starter", price: "0", priceCurrency: "USD" },
          { "@type": "Offer", name: "Professional", price: "29", priceCurrency: "USD" },
          { "@type": "Offer", name: "Enterprise", price: "99", priceCurrency: "USD" },
        ],
        featureList: [
          "Create an invoice from a plain-language description with AI",
          "Live invoice preview while you type",
          "Logo, signature, stamp and brand colour on every invoice",
          "Due-date tracking and one-click mark as paid",
          "Ready-to-send reminder emails",
          "Print or save as PDF in A4 or US Letter",
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: FAQ.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  };
}

function breadcrumbs(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}

export function blogIndexGraph(posts) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        "@id": absoluteUrl("/blog#blog"),
        url: absoluteUrl("/blog"),
        name: `${SITE_NAME} blog`,
        description: "Practical guides to invoicing, payment terms and getting paid on time.",
        publisher: organization(),
        blogPost: posts.map((p) => ({
          "@type": "BlogPosting",
          headline: p.title,
          url: absoluteUrl(postPath(p)),
          datePublished: p.date,
        })),
      },
      breadcrumbs([
        { name: "Home", path: "/" },
        { name: "Blog", path: "/blog" },
      ]),
    ],
  };
}

export function postGraph(post) {
  const url = absoluteUrl(postPath(post));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        mainEntityOfPage: url,
        url,
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        dateModified: post.updated || post.date,
        image: `${url}/opengraph-image`,
        keywords: post.tags.join(", "),
        inLanguage: "en",
        author: { "@type": "Organization", name: `${SITE_NAME} team`, url: absoluteUrl("/") },
        publisher: organization(),
        isPartOf: { "@id": absoluteUrl("/blog#blog") },
      },
      breadcrumbs([
        { name: "Home", path: "/" },
        { name: "Blog", path: "/blog" },
        { name: post.title, path: postPath(post) },
      ]),
    ],
  };
}
