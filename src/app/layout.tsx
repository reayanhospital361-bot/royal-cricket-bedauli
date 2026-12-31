import { SpeedInsights } from "@vercel/speed-insights/next";
import PWARegister from "@/components/PWARegister";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import SiteEnhancements from "./SiteEnhancements";
import { Analytics } from "@vercel/analytics/next";
import { BotIdClient } from "botid/client";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteTitle = "Royal Cricket Bedauli";
const siteDescription =
  "Royal Cricket Bedauli, Bedauli, Kapilvastu, Nepal. Follow live cricket scores, match results, tournaments, teams, players, rankings and cricket news.";

export const metadata: Metadata = {
  metadataBase: new URL("https://royal-cricket-bedauli.vercel.app"),
  title: {
    default: "Royal Cricket Bedauli | Live Cricket Scores",
    template: "%s | Royal Cricket Bedauli",
  },
  description: siteDescription,
  applicationName: siteTitle,
  verification: {
    google: "pm8G6S0sbJmE3e09gAMzLO1mwoM2s7T2HDbSVdxcmSM",
  },
  keywords: [
    "Royal Cricket Bedauli",
    "Bedauli Cricket",
    "Kapilvastu Cricket",
    "Nepal Cricket",
    "Live Cricket Score",
    "Cricket Tournament",
    "Cricket Teams",
    "Cricket Players",
    "Cricket Rankings",
    "Cricket News",
  ],
  authors: [{ name: siteTitle }],
  creator: siteTitle,
  publisher: siteTitle,
  category: "sports",
  icons: {
    icon: "/royal-cricket-logo.png",
    shortcut: "/royal-cricket-logo.png",
    apple: "/royal-cricket-logo.png",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: siteTitle,
    title: "Royal Cricket Bedauli | Live Cricket Scores",
    description: siteDescription,
    images: [
      {
        url: "/royal-cricket-logo.png",
        width: 512,
        height: 512,
        alt: "Royal Cricket Bedauli Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Royal Cricket Bedauli | Live Cricket Scores",
    description: siteDescription,
    images: ["/royal-cricket-logo.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#009270",
};

export default function RootLayout({
  children,
}: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SiteEnhancements />
        {children}
        <PWARegister />
        <SpeedInsights />
        <script dangerouslySetInnerHTML={{ __html: "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__deferredInstallPrompt=e;});" }} />
       <Analytics />
       <BotIdClient
         protect={[
             { path: "/api/ai-commentary", method: "POST" },
                 { path: "/api/push/send", method: "POST" },
                   ]}
                   />
                   
       </body>
    </html>
  );
}
