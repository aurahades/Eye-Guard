import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Eye Guard - Monitoring Tools",
  description: "An automated monitoring bot to track domains, detect risky keywords, and send instant alerts to Telegram—fast, clean, and consistent. Here to help protect your brand reputation & security.",
  keywords: ["EyeGuard", "Cyber Security", "Bot Security", "Monitoring", "Automation", "Security Tools", "SecurityAwareness"],
  authors: [{ name: "Eye Guard" }],
  openGraph: {
    title: "Eye Guard - Monitoring Tools",
    description: "An automated monitoring bot to track domains, detect risky keywords, and send instant alerts to Telegram—fast, clean, and consistent. Here to help protect your brand reputation & security.",
    url: "http://h3des.medium.com/",
    siteName: "Eye Guard",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Eye Guard - Monitoring Tools",
    description: "An automated monitoring bot to track domains, detect risky keywords, and send instant alerts to Telegram—fast, clean, and consistent. Here to help protect your brand reputation & security.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
