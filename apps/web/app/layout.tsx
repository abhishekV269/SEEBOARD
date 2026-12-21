// Purpose: Root Next.js App Router layout loading Inter, Noto Sans Devanagari, and Irish Grover fonts plus SSR theme/locale cookies.
import type { Metadata } from "next";
import { Inter, Irish_Grover, Noto_Sans_Devanagari } from "next/font/google";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { PreferencesProvider } from "@/features/preferences/preferences-provider";
import {
  LOCALE_COOKIE,
  THEME_COOKIE,
  resolveLocale,
  resolveTheme,
} from "@/i18n/dictionaries";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-devanagari",
});

const irishGrover = Irish_Grover({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-wordmark",
});

export const metadata: Metadata = {
  title: "SEEBOARD",
  description: "Multi-tenant customer-support analytics dashboard",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const theme = resolveTheme(cookieStore.get(THEME_COOKIE)?.value);
  const locale = resolveLocale(cookieStore.get(LOCALE_COOKIE)?.value);
  const htmlClassName = [
    inter.variable,
    notoDevanagari.variable,
    irishGrover.variable,
    theme === "dark" ? "dark" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <html lang={locale} className={htmlClassName}>
      <body>
        <PreferencesProvider initialTheme={theme} initialLocale={locale}>
          {children}
        </PreferencesProvider>
      </body>
    </html>
  );
}
