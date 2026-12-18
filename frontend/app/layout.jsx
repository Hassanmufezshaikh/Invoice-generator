import "./globals.css";
import { Atkinson_Hyperlegible, Bricolage_Grotesque } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/components/fx/Toaster";
import { SITE_DESCRIPTION, SITE_KEYWORDS, SITE_NAME, SITE_URL, pageOpenGraph } from "@/lib/site";

// Self-hosted at build time by next/font: the browser never calls Google.
const body = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--font-body",
});
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  display: "swap",
  variable: "--font-display",
});

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME}: free AI invoice generator`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: SITE_KEYWORDS,
  authors: [{ name: `${SITE_NAME} team` }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  alternates: { canonical: "/" },
  openGraph: pageOpenGraph({ path: "/", title: `${SITE_NAME}: free AI invoice generator`, description: SITE_DESCRIPTION, image: false }),
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME}: free AI invoice generator`,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  icons: {
    icon: "/favicon.svg",
    apple: "/logo.png",
  },
  category: "business",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#EEF2F8",
  colorScheme: "light",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${body.variable} ${display.variable}`}
      // Browser extensions (e.g. QuillBot: data-qb-installed) add attributes to
      // <html> before React hydrates. Only silences this element's own attributes.
      suppressHydrationWarning
    >
      <body>
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
