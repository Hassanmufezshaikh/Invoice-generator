import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import JsonLd from "@/components/seo/JsonLd";
import { blogStyles as s } from "@/assets/dummyStyles";
import { allPosts, formatPostDate, postPath } from "@/lib/blog";
import { blogIndexGraph } from "@/lib/structuredData";
import { pageOpenGraph } from "@/lib/site";

const DESCRIPTION = "Practical guides to invoicing, payment terms and getting paid on time, for freelancers and small businesses.";

export const metadata = {
  title: "Invoicing guides and tips",
  description: DESCRIPTION,
  alternates: { canonical: "/blog" },
  openGraph: pageOpenGraph({ path: "/blog", title: "Invoicing guides and tips | PromptToInvoice", description: DESCRIPTION }),
};

export default function BlogIndex() {
  const posts = allPosts();
  return (
    <div className={s.page}>
      <JsonLd data={blogIndexGraph(posts)} />
      <Navbar />
      <main className={s.main}>
        <div className={s.container}>
          <nav aria-label="Breadcrumb" className={s.crumbs}>
            <Link href="/" className={s.crumbLink}>Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Blog</span>
          </nav>
          <h1 className={s.title}>Invoicing guides and tips</h1>
          <p className={s.lead}>{DESCRIPTION}</p>

          <ul className={`${s.grid} list-none p-0 m-0`}>
            {posts.map((post) => (
              <li key={post.slug}>
                <Link href={postPath(post)} className={s.card}>
                  <span className={s.cardTags}>
                    {post.tags.map((t) => (
                      <span key={t} className={s.tag}>{t}</span>
                    ))}
                  </span>
                  <h2 className={s.cardTitle}>{post.title}</h2>
                  <p className={s.cardText}>{post.description}</p>
                  <p className={s.meta}>
                    <time dateTime={post.date}>{formatPostDate(post.date)}</time> · {post.readMinutes} min read
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <Footer />
    </div>
  );
}
