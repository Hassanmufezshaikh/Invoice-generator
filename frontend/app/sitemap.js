import { absoluteUrl } from "@/lib/site";
import { allPosts, postPath } from "@/lib/blog";
import { getModulesServer } from "@/lib/modulesServer";

// /sitemap.xml: every public page. The signed-in app (/app/*) is left out on
// purpose; it is private and robots.js keeps crawlers away from it.
export default async function sitemap() {
  const modules = await getModulesServer();
  const posts = allPosts();
  const newest = posts[0]?.updated || posts[0]?.date;
  return [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/blog"), lastModified: newest, changeFrequency: "weekly", priority: 0.8 },
    ...posts.map((p) => ({
      url: absoluteUrl(postPath(p)),
      lastModified: p.updated || p.date,
      changeFrequency: "monthly",
      priority: 0.7,
    })),
    ...(modules.getPaid ? [{ url: absoluteUrl("/client-not-paying"), changeFrequency: "monthly", priority: 0.8 }] : []),
    ...(modules.paperwork ? [{ url: absoluteUrl("/rent-receipt-generator"), changeFrequency: "monthly", priority: 0.8 }] : []),
    { url: absoluteUrl("/signup"), changeFrequency: "yearly", priority: 0.5 },
  ];
}
