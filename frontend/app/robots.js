import { SITE_URL, absoluteUrl } from "@/lib/site";

// /robots.txt: crawl the public site, skip the private app.
export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/app/", "/login"],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: SITE_URL,
  };
}
