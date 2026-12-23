import type { Metadata } from "next";
import { Public_Sans } from "next/font/google";
import "./globals.css";

const publicSans = Public_Sans({ variable: "--font-public-sans", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "TenderRadar Rwanda", template: "%s | TenderRadar Rwanda" },
  description:
    "Tenders, jobs, grants and scholarships in Rwanda, with requirements and deadlines set out clearly.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${publicSans.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only bg-surface p-3 font-semibold focus:not-sr-only focus:absolute focus:z-10"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
