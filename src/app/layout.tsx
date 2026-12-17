import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Analytics } from "@/components/layout/Analytics";
import { NuqsAdapter } from "nuqs/adapters/next/app";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.exo-explorer.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ExoExplorer — Exoplanets, Alien Life & ML Planet Hunting",
    template: "%s | ExoExplorer",
  },
  description:
    "Interactive dashboard visualizing 6,000+ exoplanets with habitability scoring from NASA data",
  openGraph: {
    siteName: "ExoExplorer",
    type: "website",
    locale: "en_US",
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    // PLACEHOLDER (Erik): add @handle once the X account exists
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="antialiased min-h-screen">
        <NuqsAdapter>
          <div className="relative z-10 overflow-x-hidden">
            <Navbar />
            <main className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
              {children}
            </main>
            <Footer />
          </div>
        </NuqsAdapter>
        <Analytics />
      </body>
    </html>
  );
}
