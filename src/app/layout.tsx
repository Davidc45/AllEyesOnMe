import type { Metadata } from "next";
import { Martian_Mono, JetBrains_Mono, Inter } from "next/font/google";
import "./globals.css";

// Display — wide tactical caps for the wordmark, section labels, big readouts.
const martianMono = Martian_Mono({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "700"],
});

// Mono — the default UI voice: timers, tags, data points, terminal chrome.
const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

// Sans — reserved for longer reading blocks (bot intro, descriptions, bios).
const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://alleyesonme.cc"),
  title: "All Eyes On Me — Live Feed",
  description: "A live, unmanned camera feed of a desk. No audio, no auth, just a feed.",
  openGraph: {
    title: "All Eyes On Me",
    description: "A live desk-cam, a now-playing sync, and a chatbot that answers questions about David.",
    url: "https://alleyesonme.cc",
    siteName: "All Eyes On Me",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "All Eyes On Me",
    description: "A live desk-cam, a now-playing sync, and a chatbot that answers questions about David.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${martianMono.variable} ${jetbrainsMono.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
