import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import JsonLd from "@/components/seo/JsonLd";
import { blogStyles as s } from "@/assets/dummyStyles";
import { POSTS, allPosts, formatPostDate, getPost, postPath } from "@/lib/blog";
import { postGraph } from "@/lib/structuredData";
import { pageOpenGraph } from "@/lib/site";

// Every article is built ahead of time; any other slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  const path = postPath(post);
  return {
    title: post.title,
    description: post.description,
    keywords: post.tags,
    alternates: { canonical: path },
    openGraph: pageOpenGraph({
      type: "article",
      image: false, // the colocated opengraph-image.jsx draws one per post
      path,
      title: post.title,
      description: post.description,
      publishedTime: post.date,
      modifiedTime: post.updated || post.date,
      tags: post.tags,
    }),
    twitter: { card: "summary_large_image", title: post.title, description: post.description },
  };
}

const anchor = (heading) =>
  heading
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function Block({ block }) {
  if (block.p) return <p className={s.p}>{block.p}</p>;
  if (block.tip) return <p className={s.tip}><strong>Tip: </strong>{block.tip}</p>;
  if (block.ul) return <ul className={s.ul}>{block.ul.map((i) => <li key={i}>{i}</li>)}</ul>;
  if (block.ol) return <ol className={s.ol}>{block.ol.map((i) => <li key={i}>{i}</li>)}</ol>;
  if (block.example) return <pre className={s.example}>{block.example}</pre>;
  return null;
}

export default async function BlogPost({ params }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();
  const related = allPosts().filter((p) => p.slug !== post.slug).slice(0, 3);

  return (
    <div className={s.page}>
      <JsonLd data={postGraph(post)} />
      <Navbar />
      <main className={s.main}>
        <article className={s.narrow}>
          <header className={s.articleHead}>
            <nav aria-label="Breadcrumb" className={s.crumbs}>
              <Link href="/" className={s.crumbLink}>Home</Link>
              <span aria-hidden="true">/</span>
              <Link href="/blog" className={s.crumbLink}>Blog</Link>
            </nav>
            <h1 className={s.title}>{post.title}</h1>
            <p className={s.lead}>{post.description}</p>
            <p className={s.articleMeta}>
              <time dateTime={post.date}>{formatPostDate(post.date)}</time>
              <span aria-hidden="true">·</span>
              <span>{post.readMinutes} min read</span>
              <span aria-hidden="true">·</span>
              <span>{post.tags.join(", ")}</span>
            </p>
          </header>

          <nav aria-label="In this article" className={s.toc}>
            <p className={s.tocTitle}>In this article</p>
            <ol className={s.tocList}>
              {post.sections.map((sec) => (
                <li key={sec.heading}>
                  <a href={`#${anchor(sec.heading)}`} className={s.tocLink}>{sec.heading}</a>
                </li>
              ))}
            </ol>
          </nav>

          <div className={s.body}>
            <p className={s.intro}>{post.intro}</p>
            {post.sections.map((sec) => (
              <section key={sec.heading} aria-labelledby={anchor(sec.heading)}>
                <h2 id={anchor(sec.heading)} className={s.h2}>{sec.heading}</h2>
                {sec.blocks.map((b, i) => (
                  <Block key={i} block={b} />
                ))}
              </section>
            ))}
          </div>

          <aside className={s.cta}>
            <div>
              <p className={s.ctaTitle}>Write your next invoice in one sentence</p>
              <p className={s.ctaText}>Describe the job and PromptToInvoice builds the invoice. Free to start.</p>
            </div>
            <Link href="/signup" className={s.ctaButton}>
              Start free <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </aside>
        </article>

        {related.length > 0 && (
          <section className={`${s.container} mt-4`} aria-labelledby="related-title">
            <h2 id="related-title" className={s.relatedTitle}>Keep reading</h2>
            <ul className={`${s.grid} list-none p-0 m-0`}>
              {related.map((p) => (
                <li key={p.slug}>
                  <Link href={postPath(p)} className={s.card}>
                    <h3 className={s.cardTitle}>{p.title}</h3>
                    <p className={s.cardText}>{p.description}</p>
                    <p className={s.meta}>{p.readMinutes} min read</p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <Footer />
    </div>
  );
}
