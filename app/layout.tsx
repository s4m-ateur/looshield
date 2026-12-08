import type { Metadata, Viewport } from "next";
import { Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";

// Self-hosted Hindi font (downloaded at build time, served from our own domain). Its unicode-range covers
// only Devanagari, so English text keeps the system font and English readers never download it.
const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "700", "800", "900"],
  variable: "--font-devanagari",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  fallback: [],
});

/** Absolute base for link previews: NEXT_PUBLIC_SITE_URL, else the production address. */
function siteUrl(): URL {
  try {
    return new URL(process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://looshield.vercel.app");
  } catch {
    return new URL("https://looshield.vercel.app");
  }
}

const SHARE_TITLE = "LooShield — Is it safe to work today?";
const SHARE_DESCRIPTION =
  "Hour-by-hour heat risk, safe work times and a simple safety plan for India's outdoor workers, in English and Hindi.";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: "LooShield: when is it safe to work in the heat?",
  description:
    "Heat-safety planner for India's outdoor workers: hourly heat risk, safe work windows and a simple safety plan.",
  // The og:image itself comes from app/opengraph-image.tsx (Next adds it with an absolute URL).
  openGraph: {
    type: "website",
    url: "/",
    siteName: "LooShield",
    title: SHARE_TITLE,
    description: SHARE_DESCRIPTION,
    locale: "en_IN",
    alternateLocale: ["hi_IN"],
  },
  twitter: {
    card: "summary_large_image",
    title: SHARE_TITLE,
    description: SHARE_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#d9540a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`h-full antialiased ${devanagari.variable}`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
