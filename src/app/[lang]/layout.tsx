import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Dela_Gothic_One, Geologica, Sofia_Sans_Extra_Condensed } from "next/font/google";
import "../globals.css";
import { isLocale, locales, type Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { I18nProvider } from "@/components/providers/I18nProvider";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { Nav } from "@/components/layout/Nav";
import { Footer } from "@/components/layout/Footer";
import { Preloader } from "@/components/layout/Preloader";
import { Cursor } from "@/components/layout/Cursor";
import { StickyBar } from "@/components/layout/StickyBar";
import { PageCurtain } from "@/components/layout/PageCurtain";

const dela = Dela_Gothic_One({ weight: "400", subsets: ["latin", "cyrillic"], variable: "--font-dela", display: "swap" });
const geologica = Geologica({ subsets: ["latin", "cyrillic"], variable: "--font-geologica", display: "swap" });
const sofia = Sofia_Sans_Extra_Condensed({ weight: "900", style: "italic", subsets: ["latin", "cyrillic"], variable: "--font-sofia", display: "swap" });

export const dynamicParams = false;
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://mensfit.uz";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const d = getDictionary(lang);
  return {
    metadataBase: new URL(siteUrl),
    title: { default: d.meta.title, template: `%s · Men’s Fit & Lady Fit` },
    description: d.meta.description,
    alternates: {
      canonical: `/${lang}`,
      languages: Object.fromEntries(locales.map((l) => [l, `/${l}`])),
    },
    openGraph: { title: d.meta.title, description: d.meta.description, images: ["/img/gym/k5.jpg"], type: "website", locale: lang },
    icons: { icon: "/favicon.svg" },
  };
}

export const viewport: Viewport = {
  themeColor: "#0A0A0B",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function LangLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale = lang as Locale;
  const dict = getDictionary(locale);

  return (
    <html lang={locale} className={`${dela.variable} ${geologica.variable} ${sofia.variable}`}>
      <body>
        <I18nProvider locale={locale} dict={dict}>
          <SmoothScroll>
            <Preloader />
            <PageCurtain />
            <Nav />
            <main id="main">{children}</main>
            <Footer />
            <StickyBar />
            <Cursor />
          </SmoothScroll>
        </I18nProvider>
        <div className="grain" aria-hidden="true" />
      </body>
    </html>
  );
}
