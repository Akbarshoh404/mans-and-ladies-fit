import { isLocale, type Locale } from "@/i18n/config";
import { faq, clubs } from "@/lib/data";
import { Hero } from "@/components/sections/Hero";
import { Marquee } from "@/components/sections/Marquee";
import { Statement } from "@/components/sections/Statement";
import { LoadBar } from "@/components/sections/LoadBar";
import { Clubs } from "@/components/sections/Clubs";
import { Live } from "@/components/sections/Live";
import { Split } from "@/components/sections/Split";
import { Bench } from "@/components/sections/Bench";
import { Results } from "@/components/sections/Results";
import { Amenities } from "@/components/sections/Amenities";
import { Shop } from "@/components/sections/Shop";
import { Plans } from "@/components/sections/Plans";
import { Coaches } from "@/components/sections/Coaches";
import { Booking } from "@/components/sections/Booking";
import { Reviews } from "@/components/sections/Reviews";
import { Faq } from "@/components/sections/Faq";
import { Trial } from "@/components/sections/Trial";

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : "en";

  const jsonLd = [
    ...clubs.map((c) => ({
      "@context": "https://schema.org",
      "@type": "ExerciseGym",
      name: `Men’s Fit & Lady Fit — ${c.name[locale]}`,
      telephone: c.phone,
      address: { "@type": "PostalAddress", streetAddress: c.address[locale], addressLocality: "Tashkent", addressCountry: "UZ" },
      aggregateRating: { "@type": "AggregateRating", ratingValue: c.rating, bestRating: 10, ratingCount: c.ratingCount },
      image: c.photo,
    })),
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q[locale], acceptedAnswer: { "@type": "Answer", text: f.a[locale] } })),
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Hero />
      <Marquee />
      <Statement />
      <LoadBar />
      <Clubs />
      <Live />
      <Split />
      <Bench />
      <Results />
      <Amenities />
      <Shop />
      <Plans />
      <Coaches />
      <Booking />
      <Reviews />
      <Faq />
      <Trial />
    </>
  );
}
