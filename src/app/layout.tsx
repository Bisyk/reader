import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AppShell } from "@/features/shared/components/app-shell";
import { ServiceWorkerRegistration } from "@/features/shared/pwa/service-worker-registration";
import { Toaster } from "sonner";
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
  title: "PDF Reader",
  description: "A local-first PDF reading workspace",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <ServiceWorkerRegistration />
        <Toaster richColors position="top-right" />
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
