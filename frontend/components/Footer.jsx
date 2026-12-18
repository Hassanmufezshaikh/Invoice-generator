import Link from "next/link";
import { footerStyles as s } from "@/assets/dummyStyles";

const Footer = () => {
  return (
    <footer className={s.footer}>
      <div className={s.container}>
        <p className="m-0 text-sm text-ink-soft">
          &copy; {new Date().getFullYear()} PromptToInvoice. Developed by Riveen_Official.
        </p>
        <nav className="flex gap-1" aria-label="Footer">
          <Link href="/blog" className={s.link}>Blog</Link>
          <a href="/llms.txt" className={s.link}>llms.txt</a>
          <a href="/terms" className={s.link}>Terms</a>
          <a href="/privacy" className={s.link}>Privacy</a>
        </nav>
      </div>
    </footer>
  );
};

export default Footer;
