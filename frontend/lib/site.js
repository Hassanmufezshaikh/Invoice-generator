// One place for the facts every SEO surface repeats: page metadata, JSON-LD,
// the sitemap, robots.txt, llms.txt and the share images.
//
// Set NEXT_PUBLIC_SITE_URL to the public address (for example
// https://prompttoinvoice.com) when building for production; canonical URLs,
// the sitemap and llms.txt all use it.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:5173").replace(/\/+$/, "");

export const SITE_NAME = "PromptToInvoice";

export const SITE_TAGLINE = "Describe the job. Get the invoice.";

export const SITE_DESCRIPTION =
  "Free AI invoice generator for freelancers and small businesses. Describe the job in one sentence and get a professional, ready-to-send invoice with your logo, tax and due date.";

export const SITE_KEYWORDS = [
  "invoice generator",
  "AI invoice generator",
  "free invoice maker",
  "invoice template",
  "freelance invoice",
  "small business invoicing",
  "create invoice online",
  "invoice from text",
];

export function absoluteUrl(path = "/") {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

// Renders a JSON-LD object safely: "<" is escaped so text can never close the
// script tag (see node_modules/next/dist/docs/app/guides/json-ld.md).
export function jsonLdString(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

// Open Graph for a page. A page's `openGraph` replaces the root layout's
// instead of merging with it, so every page builds the full object here.
// Pages with their own opengraph-image file pass `image: false`.
export function pageOpenGraph({ path, title, description, type = "website", image = true, ...rest }) {
  return {
    type,
    siteName: SITE_NAME,
    locale: "en_US",
    url: path,
    title,
    description,
    ...(image ? { images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE_NAME}: ${SITE_TAGLINE}` }] } : {}),
    ...rest,
  };
}
