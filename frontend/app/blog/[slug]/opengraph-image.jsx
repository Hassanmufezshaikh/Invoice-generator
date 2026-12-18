import { OG_SIZE, ogImage } from "@/lib/ogImage";
import { POSTS, getPost } from "@/lib/blog";

export const alt = "PromptToInvoice guide";
export const size = OG_SIZE;
export const contentType = "image/png";

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export default async function Image({ params }) {
  const { slug } = await params;
  const post = getPost(slug);
  return ogImage({
    eyebrow: post ? post.tags[0] : "Guide",
    title: post ? post.title : "Invoicing guides",
    footer: post ? `${post.readMinutes} min read` : "",
  });
}
