import type { Metadata } from "next";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { LadyClasses, LadyHero, LadyPrice, LadyPrivacy } from "@/components/lady/LadySections";
import { Plans } from "@/components/sections/Plans";
import { Trial } from "@/components/sections/Trial";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const d = getDictionary(lang);
  return {
    title: { absolute: d.meta.ladyTitle },
    description: d.meta.ladyDescription,
    alternates: { canonical: `/${lang}/lady-fit`, languages: Object.fromEntries(locales.map((l) => [l, `/${l}/lady-fit`])) },
    openGraph: { title: d.meta.ladyTitle, description: d.meta.ladyDescription, images: ["/img/gen/lady.png"] },
  };
}

export default function LadyPage() {
  return (
    <div className="theme-lady bg-[var(--bg)] text-[var(--fg)]">
      <LadyHero />
      <LadyClasses />
      <LadyPrivacy />
      <LadyPrice />
      <Plans defaultSection="lady" index={3} />
      <Trial defaultClub="beruniy" defaultSection="lady" image="/img/gym/k10.jpg" lady />
    </div>
  );
}
