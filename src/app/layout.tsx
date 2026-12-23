import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import {
  APP_DESCRIPTION,
  APP_NAME,
  AUTHOR,
  GOOGLE_SITE_VERIFICATION,
  PUBLIC_URL,
  SEO_KEYWORDS,
  SEO_TITLE,
} from "@/lib/config";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(PUBLIC_URL),
  title: { default: SEO_TITLE, template: `%s · ${APP_NAME}` },
  description: APP_DESCRIPTION,
  applicationName: APP_NAME,
  keywords: SEO_KEYWORDS,
  category: "technology",
  authors: [{ name: AUTHOR.name, url: AUTHOR.url }],
  creator: AUTHOR.name,
  openGraph: {
    siteName: APP_NAME,
    type: "website",
    locale: "en_US",
    title: SEO_TITLE,
    description: APP_DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: SEO_TITLE,
    description: APP_DESCRIPTION,
    creator: "@jaspreet6090",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  ...(GOOGLE_SITE_VERIFICATION.length
    ? { verification: { google: GOOGLE_SITE_VERIFICATION } }
    : {}),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
