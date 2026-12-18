import { SITE_DESCRIPTION, SITE_NAME, absoluteUrl } from "@/lib/site";
import { allPosts, postPath, postToMarkdown } from "@/lib/blog";

// /llms-full.txt: every guide in full, as one Markdown file, so an assistant
// can read the content without crawling each page.
export const dynamic = "force-static";

export function GET() {
  const parts = [`# ${SITE_NAME} guides`, "", `> ${SITE_DESCRIPTION}`, ""];
  for (const post of allPosts()) {
    parts.push("---", "", postToMarkdown(post, absoluteUrl(postPath(post))));
  }
  return new Response(parts.join("\n"), {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
