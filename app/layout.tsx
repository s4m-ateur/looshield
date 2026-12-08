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

export const metadata: Metadata = {
  title: "LooShield: when is it safe to work in the heat?",
  description:
    "Heat-safety planner for India's outdoor workers: hourly heat risk, safe work windows and a simple safety plan.",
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
