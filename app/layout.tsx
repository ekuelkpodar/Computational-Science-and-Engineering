import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CommandPalette } from "@/components/search/CommandPalette";
import { themeScript } from "@/components/layout/ThemeToggle";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "CSE Atlas — Explore the Computational Sciences", template: "%s · CSE Atlas" },
  description: "An interactive atlas of computational science and engineering: disciplines, concepts, methods, industries, problems, software, learning paths and live scientific demonstrations.",
  openGraph: { type: "website", siteName: "CSE Atlas", title: "CSE Atlas — Explore the Computational Sciences", description: "Discover how mathematics, algorithms, simulation and AI are used across science, engineering and industry." },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#fbfcfe" }, { media: "(prefers-color-scheme: dark)", color: "#0a1022" }],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-screen flex-col font-sans">
        <a href="#main" className="skip-link">Skip to content</a>
        <Header />
        <main id="main" className="flex-1">{children}</main>
        <Footer />
        <CommandPalette />
      </body>
    </html>
  );
}
