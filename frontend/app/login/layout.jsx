import { pageOpenGraph } from "@/lib/site";

// Sign-in needs no search ranking of its own, but its links should be followed.
export const metadata = {
  title: "Sign in",
  description: "Sign in to PromptToInvoice to create, send and track your invoices.",
  alternates: { canonical: "/login" },
  openGraph: pageOpenGraph({ path: "/login", title: "Sign in | PromptToInvoice", description: "Sign in to PromptToInvoice to create, send and track your invoices." }),
  robots: { index: false, follow: true },
};

export default function LoginLayout({ children }) {
  return children;
}
