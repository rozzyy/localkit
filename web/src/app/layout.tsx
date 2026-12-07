import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE = "https://localkit.tanyadev.my.id";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "LocalKit — Private image & PDF tools that run in your browser",
    template: "%s — LocalKit",
  },
  description:
    "Compress, resize & convert images and merge PDFs — 100% in your browser. No upload, no limits, no tracking. Your files never leave your device.",
  keywords: [
    "compress image",
    "resize image",
    "convert image",
    "merge pdf",
    "images to pdf",
    "private",
    "offline",
    "no upload",
  ],
  openGraph: {
    title: "LocalKit — Private file tools that never upload your files",
    description:
      "Compress, resize & convert images and merge PDFs, 100% in your browser. No upload, no tracking.",
    url: SITE,
    siteName: "LocalKit",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--bg)] text-[var(--fg)]">
        <Nav />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
