import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import FeedbackWidget from "@/components/FeedbackWidget";
import StringToggleWrapper from "@/components/StringToggleWrapper";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GetMe.ai — AI-Driven Campus Placement Platform",
  description: "Intelligent campus placement platform powered by AI. Connecting students, recruiters, and institutions.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen`}>
        <Providers>
          {children}
          <FeedbackWidget />
          <StringToggleWrapper />
        </Providers>
      </body>
    </html>
  );
}
