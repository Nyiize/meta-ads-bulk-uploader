import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Meta Ads Bulk Uploader — Matthias Kupka",
  description:
    "Upload dozens of Facebook/Instagram ads at once through Meta's Marketing API",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased dark`}>
      <body className="min-h-full bg-[#09090b] text-zinc-100 font-sans">
        {children}
      </body>
    </html>
  );
}
