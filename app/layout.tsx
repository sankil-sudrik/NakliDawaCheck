import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono, Noto_Sans_Devanagari } from "next/font/google";
import type { ReactNode } from "react";
import { Providers } from "@/components/Providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter", display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-display-serif", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: "500", variable: "--font-jetbrains", display: "swap" });
const deva = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-deva",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Nakli Dawa Check", template: "%s · Nakli Dawa Check" },
  description:
    "A 10-second check before you buy medicine for someone you love. Photograph a strip, compare its QR with the print, and look it up in CDSCO flagged batch lists.",
  applicationName: "Nakli Dawa Check",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Dawa Check", statusBarStyle: "default" },
  openGraph: {
    title: "Nakli Dawa Check",
    description: "A 10-second check before you buy medicine for someone you love.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0F5E57",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${serif.variable} ${mono.variable} ${deva.variable}`}>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-btn focus:bg-brand focus:px-4 focus:py-3 focus:text-brand-ink"
        >
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
