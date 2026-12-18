import "./globals.css";
import { Atkinson_Hyperlegible, Bricolage_Grotesque } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/components/fx/Toaster";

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
  title: "PromptToInvoice",
  description: "Describe the job in plain words and get a ready-to-send invoice.",
  icons: {
    icon: "/favicon.svg",
  },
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
