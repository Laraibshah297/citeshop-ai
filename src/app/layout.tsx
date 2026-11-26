import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CiteShop — Structured Catalog & Search Readiness for Shopify and WooCommerce",
  description:
    "Audit, structure, and publish Product JSON-LD, MerchantReturnPolicy, Shopify Metafields, WooCommerce attributes, and /llms.txt feeds.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#F7F6F2] text-[#161615] antialiased selection:bg-[#166534]/15 selection:text-[#166534]">
        {children}
      </body>
    </html>
  );
}
