import type { Metadata, Viewport } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Lookup Lab — Number & UPI Lookup Demo",
  description:
    "A UI/UX demo of a number and UPI lookup interface powered entirely by synthetic data. No real identity, telecom, or banking checks are performed.",
  applicationName: "Lookup Lab",
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#070b16",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ink font-sans text-slate-100 antialiased selection:bg-cyan-400/30 selection:text-cyan-50">
        {children}
      </body>
    </html>
  );
}