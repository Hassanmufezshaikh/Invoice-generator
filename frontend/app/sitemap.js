import { absoluteUrl } from "@/lib/site";
import { allPosts, postPath } from "@/lib/blog";

// /sitemap.xml: every public page. The signed-in app (/app/*) is left out on
// purpose; it is private and robots.js keeps crawlers away from it.
export default function sitemap() {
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
    { url: absoluteUrl("/client-not-paying"), changeFrequency: "monthly", priority: 0.8 },
    { url: absoluteUrl("/signup"), changeFrequency: "yearly", priority: 0.5 },
  ];
}
