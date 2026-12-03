import type { Metadata, Viewport } from "next";
import { Nunito, Source_Serif_4 } from "next/font/google";
import { Suspense } from "react";
import { Header } from "@/components/Header";
import { NextRaceActivity } from "@/components/NextRaceActivity";
import { TabBar } from "@/components/TabBar";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Toaster } from "@/components/ui/sonner";
import { DICTIONARIES } from "@/lib/i18n/content";
import { LocaleProvider } from "@/lib/i18n/LocaleProvider";
import { cn } from "@/lib/utils";
import "./globals.css";

// Fallbacks for New York and SF Pro Rounded outside Apple devices.
const sourceSerif = Source_Serif_4({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-source-serif",
});
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito" });

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://f1-dashboard.gabrielcutas.com",
  ),
  title: {
    default: DICTIONARIES.en.meta.title,
    template: `%s · ${DICTIONARIES.en.app.name}`,
  },
  description: DICTIONARIES.en.meta.description,
  applicationName: DICTIONARIES.en.app.name,
  openGraph: {
    title: DICTIONARIES.en.meta.title,
    description: DICTIONARIES.en.meta.description,
    type: "website",
    images: [{ url: "/api/og", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("dark font-sans", sourceSerif.variable, nunito.variable)}
    >
      <body className="flex min-h-svh flex-col">
        <ThemeProvider>
          <LocaleProvider>
            <Header />
            <Suspense fallback={null}>
              <NextRaceActivity />
            </Suspense>
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-10 sm:px-6">
              {children}
            </main>
            <footer className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 pb-32 text-[12px] text-muted-foreground sm:px-6 md:pb-16">
              <p>{DICTIONARIES.en.app.sourceNotice}</p>
              <p>{DICTIONARIES.en.app.footer}</p>
            </footer>
            <TabBar />
            <Toaster />
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
