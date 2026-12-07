import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n";
import { clubs, getClub } from "@/lib/data";
import { ClubPage } from "@/components/club/ClubSections";
import { Trial } from "@/components/sections/Trial";

export const dynamicParams = false;
export function generateStaticParams() {
  return clubs.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string; slug: string }> }): Promise<Metadata> {
  const { lang, slug } = await params;
  const club = getClub(slug);
  if (!isLocale(lang) || !club) return {};
  const d = getDictionary(lang);
  const title = `${club.name[lang]} — ${club.lady ? "Lady Fit" : "Men’s Fit"}`;
  return {
    title,
    description: `${club.address[lang]} · ${club.phone} · ${d.meta.description}`,
    alternates: { canonical: `/${lang}/clubs/${slug}`, languages: Object.fromEntries(locales.map((l) => [l, `/${l}/clubs/${slug}`])) },
    openGraph: { title, images: [club.gallery[0]] },
  };
}

export default async function Page({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { slug } = await params;
  const club = getClub(slug);
  if (!club) notFound();
  return (
    <>
      <ClubPage slug={club.slug} />
      <Trial defaultClub={club.slug} defaultSection={club.lady ? "lady" : "men"} image={club.gallery[1] ?? club.photo} lady={club.lady} />
    </>
  );
}
