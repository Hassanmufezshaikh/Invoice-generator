import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, absoluteUrl } from "@/lib/site";
import { allPosts, postPath } from "@/lib/blog";
import { FAQ } from "@/lib/faq";

// /llms.txt (https://llmstxt.org): a short Markdown guide to this site for AI
// assistants and answer engines. Built once at build time.
export const dynamic = "force-static";

export function GET() {
  const posts = allPosts();
  const body = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    `${SITE_NAME} (${SITE_TAGLINE}) is a web app for freelancers and small businesses. You describe a job in plain language, for example "3 pages at $400 each for Northwind Cafe, due in 30 days", and it produces a complete invoice: client, line items, tax, totals, due date, plus your logo, signature and brand colour. Fields filled by the AI are highlighted so you can check them before sending. You can also create and edit invoices by hand, track what is due or late on a dashboard, mark invoices paid, draft reminder emails, and print or save invoices as PDF in A4 or US Letter.`,
    "",
    "## Product",
    "",
    `- [Home](${absoluteUrl("/")}): what ${SITE_NAME} does, how it works, features and pricing`,
    `- [Pricing](${absoluteUrl("/#pricing")}): invoicing is free; a recovery pack for a late client (MSMED Act interest, demand notice, MSME ODR filing pack) and Pro (₹399/month) are coming soon, with a waitlist`,
    `- [Create a free account](${absoluteUrl("/signup")}): sign up to create invoices`,
    "",
    "## Guides",
    "",
    ...posts.map((p) => `- [${p.title}](${absoluteUrl(postPath(p))}): ${p.description}`),
    "",
    "## Frequently asked questions",
    "",
    ...FAQ.map((f) => `- **${f.q}** ${f.a}`),
    "",
    "## Optional",
    "",
    `- [Full text of every guide](${absoluteUrl("/llms-full.txt")}): all blog articles as one Markdown file`,
    `- [Sitemap](${absoluteUrl("/sitemap.xml")})`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
