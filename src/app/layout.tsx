import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import PageTransition from "@/components/PageTransition";
import ThemeProvider from "@/components/ThemeProvider";
import ServiceWorkerRegistrar from "@/components/ServiceWorkerRegistrar";
import AppShell from "@/components/AppShell";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: "What2Eat",
  description: "Smart food decisions, every day",
  manifest: "/manifest.json",
  themeColor: "#F4C430",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "What2Eat",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${poppins.variable} h-full antialiased`}
    >
      <head>
        <link rel="apple-touch-icon" href="/logo.png" />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
        <ServiceWorkerRegistrar />
        <ThemeProvider>
          <AppShell>
            <PageTransition>{children}</PageTransition>
          </AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
