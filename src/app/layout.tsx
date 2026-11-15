import type { Metadata } from "next";
import { Fraunces, Instrument_Sans } from "next/font/google";
import { cookies } from "next/headers";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import { LanguageProvider } from "@/i18n/LanguageProvider";
import { CurrencyProvider } from "@/currency/CurrencyProvider";
import { DEFAULT_LANG, Lang } from "@/i18n/dictionaries";
import { Currency } from "@/currency/CurrencyProvider";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-instrument",
  display: "swap",
});

const SITE_TITLE = "Contai - The Art Market";
const SITE_DESCRIPTION = "Discover and reserve original art from artists in Hungary and Romania";

export const metadata: Metadata = {
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    siteName: "Contai",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jar = cookies();
  const langCookie = jar.get("contai_lang")?.value;
  const lang: Lang = (langCookie === "hu" || langCookie === "en" || langCookie === "ro")
    ? langCookie
    : DEFAULT_LANG;

  const curCookie = jar.get("contai_currency")?.value;
  const currency: Currency = (curCookie === "HUF" || curCookie === "EUR" || curCookie === "RON")
    ? curCookie
    : "HUF";

  return (
    <html lang={lang} className={`${fraunces.variable} ${instrumentSans.variable}`}>
      <body>
        <LanguageProvider initialLang={lang}>
          <CurrencyProvider initialCurrency={currency}>{children}</CurrencyProvider>
        </LanguageProvider>
        {/* Page views and visitor counts. Until this exists there is no way
            to tell "nobody came" from "people came and left". */}
        <Analytics />
        {/* Real load times from real phones — this is what will show whether
            the slow offer and message buttons are as bad as they feel. */}
        <SpeedInsights />
      </body>
    </html>
  );
}