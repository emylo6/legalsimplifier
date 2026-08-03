import type { Metadata } from "next";
import { Nunito_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";

// Nunito Sans is a free stand-in for Proxima Nova. The variable is named
// --font-sans so the `--font-sans: var(--font-sans)` mapping in globals.css
// resolves; the old --font-geist-sans was consumed by nothing.
const nunitoSans = Nunito_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Legal Language Simplifier",
  description:
    "Paste or upload a legal document and get a plain-language explanation tailored to your audience — not legal advice.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${nunitoSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
