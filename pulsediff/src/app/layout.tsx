import type { Metadata } from "next";
import { IBM_Plex_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-ibm-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "PulseDiff — API Contract & Latency Regression Workbench",
  description:
    "Compare two HTTP API endpoints with burst requests to detect breaking JSON schema regressions and p50/p95 tail latency spikes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${ibmPlexSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#0B0D10] text-[#E6EAF0] font-sans flex flex-col selection:bg-[#4F8FF7]/25 selection:text-[#E6EAF0]">
        {children}
      </body>
    </html>
  );
}
