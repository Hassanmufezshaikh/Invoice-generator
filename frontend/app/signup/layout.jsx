import { pageOpenGraph } from "@/lib/site";

const TITLE = "Create a free account";
const DESCRIPTION = "Create a free PromptToInvoice account and turn a one-sentence job description into a ready-to-send invoice.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/signup" },
  openGraph: pageOpenGraph({ path: "/signup", title: `${TITLE} | PromptToInvoice`, description: DESCRIPTION }),
};

export default function SignupLayout({ children }) {
  return children;
}
