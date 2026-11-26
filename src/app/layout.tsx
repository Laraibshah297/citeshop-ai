import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CiteShop AI — Agentic Commerce & GEO Platform for Shopify & WooCommerce",
  description:
    "Yoast SEO for AI Shopping Agents. Audit, enrich, simulate, and sync structured JSON-LD Schema, Shopify Metafields, WooCommerce Attributes, /llms.txt, and UCP feeds for ChatGPT Shopping, Google Gemini, and Perplexity.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#07090E] text-slate-100 antialiased selection:bg-indigo-500/30 selection:text-indigo-200">
        {children}
      </body>
    </html>
  );
}
