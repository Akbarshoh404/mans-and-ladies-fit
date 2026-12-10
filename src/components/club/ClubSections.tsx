"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useLenis } from "@/components/providers/SmoothScroll";
import { useAnchorNav } from "@/components/layout/Nav";
import { whenReady } from "@/components/layout/Preloader";
import { Button } from "@/components/ui/Button";
import { OpenBadge } from "@/components/sections/Clubs";
import { fmtTime, getClub, t, tashkentWeekday, yandexSearch, yandexWidget, type ClubSlug } from "@/lib/data";
import { useNow } from "@/lib/hooks";
import { gsap, MQ, SplitText, useGSAP } from "@/lib/gsap";
import { revealSection } from "@/lib/reveal";

export function ClubPage({ slug }: { slug: ClubSlug }) {
  const club = getClub(slug)!;
  const { dict, locale } = useI18n();
  const c = dict.club;
  const onAnchor = useAnchorNav();
  const lenis = useLenis();
  const now = useNow();
  const today = now ? tashkentWeekday(now) : -1;
  const root = useRef<HTMLDivElement>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const accent = club.lady ? "text-lady-500" : "text-red-500";

  useGSAP(
    () => {
      const off = revealSection(root.current!);
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        const split = SplitText.create("[data-club-title]", { type: "words,chars", mask: "chars", wordsClass: "inline-block whitespace-nowrap" });
        gsap.set(split.chars, { yPercent: 110 });
        const offReady = whenReady(() => gsap.to(split.chars, { yPercent: 0, duration: 1.1, stagger: 0.03, ease: "expo.out", delay: 0.15, onComplete: () => split.revert() }));
        gsap.fromTo("[data-hero-img]", { scale: 1.12 }, { scale: 1, duration: 6, ease: "power2.out" });
        gsap.to("[data-hero-img]", { yPercent: 12, ease: "none", scrollTrigger: { trigger: "[data-club-hero]", start: "top top", end: "bottom top", scrub: true } });
        gsap.utils.toArray<HTMLElement>("[data-gal]").forEach((g, i) => {
          gsap.fromTo(g, { yPercent: (i % 3) * 4 - 4 }, { yPercent: -((i % 3) * 4 - 4), ease: "none", scrollTrigger: { trigger: g, start: "top bottom", end: "bottom top", scrub: true } });
        });
        return () => {
          offReady();
          split.revert();
        };
      });
      return () => {
        off();
        mm.revert();
      };
    },
    { scope: root, dependencies: [slug] },
  );

  useEffect(() => {
    if (lightbox === null) return;
    lenis?.stop();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight") setLightbox((i) => (i === null ? i : (i + 1) % club.gallery.length));
      if (e.key === "ArrowLeft") setLightbox((i) => (i === null ? i : (i - 1 + club.gallery.length) % club.gallery.length));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      lenis?.start();
    };
  }, [lightbox, lenis, club.gallery.length]);

  const days = dict.live.days;
  const hoursText = club.hours.close ? `${fmtTime(club.hours.open)} – ${fmtTime(club.hours.close)}` : `${dict.common.from} ${fmtTime(club.hours.open)}`;

  return (
    <div ref={root} className={club.lady ? "[--accent:var(--color-lady-500)]" : ""}>
      {/* HERO */}
      <section data-club-hero className="relative isolate flex min-h-[max(92svh,640px)] flex-col justify-end overflow-hidden pb-14 pt-32" aria-labelledby="club-title">
        <div data-hero-img className="absolute inset-0 -z-10">
          <Image src={club.gallery[0]} alt={`${t(club.name, locale)} — ${t(club.district, locale)}`} fill priority sizes="100vw" className="object-cover" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink-950/60 via-ink-950/35 to-ink-950" />
        <div className="container-x">
          <nav aria-label="Breadcrumb" className="label !text-[11px] text-bone-200">
            <Link href={`/${locale}#clubs`} className="hover:text-bone-50">{c.breadcrumb}</Link>
            <span className="mx-2">/</span>
            <span className="text-bone-50">{t(club.name, locale)}</span>
          </nav>
          <div className="mt-5">
            <OpenBadge club={club} now={now} />
          </div>
          <h1 id="club-title" data-club-title className="font-display mt-4 text-[clamp(36px,9.6vw,172px)] leading-[0.92]">
            {club.short}
          </h1>
          <div className="mt-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <p className="max-w-[560px] text-[17px] text-bone-200">{t(club.address, locale)}</p>
            <div className="flex flex-wrap gap-3">
              <Button href={yandexSearch(club.mapQuery)} variant={club.lady ? "lady" : "primary"}>{dict.amenities.route}</Button>
              <Button href={club.phoneHref} variant="ghost">{club.phone}</Button>
            </div>
          </div>
        </div>
      </section>

      {/* INFO */}
      <section className="container-x grid gap-5 py-20 lg:grid-cols-[1fr_1.35fr_0.95fr]" data-reveal-stagger>
        <div className="card p-7">
          <p className={`label ${accent}`}>{c.hours}</p>
          <ul className="mt-6 flex flex-col">
            {days.map((d, i) => (
              <li key={d} className={`flex justify-between border-b border-white/[0.06] py-3 text-[15px] last:border-0 ${i === today ? "text-bone-50" : "text-bone-200"}`}>
                <span className="flex items-center gap-2">
                  {d}
                  {i === today && <span className={`label rounded-full px-2 py-0.5 !text-[9px] text-white ${club.lady ? "bg-lady-500" : "bg-red-500"}`}>{dict.common.today}</span>}
                </span>
                <span className="tabular">{hoursText}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="card relative min-h-[380px] overflow-hidden">
          <iframe title={`${t(club.name, locale)} — map`} src={yandexWidget(club.mapQuery)} loading="lazy" className="absolute inset-0 h-full w-full border-0 [filter:grayscale(1)_invert(0.92)_contrast(0.9)]" allowFullScreen />
          {club.transport && (
            <ul className="absolute bottom-4 left-4 right-4 flex flex-col gap-1.5 rounded-2xl bg-ink-950/85 p-4 text-[13px] text-bone-200 backdrop-blur-md sm:right-auto">
              {club.transport.map((tr) => (
                <li key={tr.en}>• {t(tr, locale)}</li>
              ))}
            </ul>
          )}
        </div>
        <div className="card flex flex-col gap-6 p-7">
          <p className={`label ${accent}`}>{c.contact}</p>
          <div>
            <p className="label !text-[10px] text-ink-400">{c.phone}</p>
            <a href={club.phoneHref} className="font-display tabular mt-1 block text-[22px] hover:text-red-500">{club.phone}</a>
          </div>
          {club.telegram && (
            <div>
              <p className="label !text-[10px] text-ink-400">Telegram</p>
              <a href={club.telegram} target="_blank" rel="noopener noreferrer" className="font-display mt-1 block text-[18px] hover:text-red-500">@{club.telegram.split("/").pop()}</a>
            </div>
          )}
          {club.instagram && (
            <div>
              <p className="label !text-[10px] text-ink-400">Instagram</p>
              <a href={club.instagram} target="_blank" rel="noopener noreferrer" className="font-display mt-1 block break-all text-[18px] hover:text-red-500">@{club.instagram.split("/").filter(Boolean).pop()}</a>
            </div>
          )}
          <div>
            <p className="label !text-[10px] text-ink-400">{c.rating}</p>
            <p className="font-display mt-1 text-[22px]">
              {club.rating} <span className={accent}>★</span> <span className="text-[14px] text-ink-400">· {club.ratingCount} 1Fit</span>
            </p>
          </div>
        </div>
      </section>

      {/* AMENITIES + CLASSES */}
      <section className="container-x grid gap-10 pb-10 lg:grid-cols-2">
        {[
          [c.amenities, club.amenities],
          [c.classes, club.classes],
        ].map(([title, list]) => (
          <div key={title as string} data-reveal>
            <p className={`label mb-5 ${accent}`}>{title as string}</p>
            <ul className="flex flex-wrap gap-2">
              {(list as typeof club.amenities).map((a) => (
                <li key={a.en} className="chip">{t(a, locale)}</li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {/* GALLERY */}
      <section className="container-x py-20" aria-labelledby="gallery-title">
        <p className={`label mb-5 ${accent}`} data-reveal>{c.galleryLabel}</p>
        <h2 id="gallery-title" className="flex flex-wrap items-end gap-x-5">
          <span className="split-line"><span data-reveal-line className="font-display block text-[clamp(34px,7vw,104px)]">{c.galleryTitle}</span></span>
          <span className="split-line"><span data-reveal-line className={`font-accent block text-[clamp(40px,7.6vw,112px)] ${accent}`}>{c.galleryAccent}</span></span>
        </h2>
        <div className="mt-12 grid auto-rows-[220px] grid-cols-2 gap-3 md:auto-rows-[260px] md:grid-cols-4">
          {club.gallery.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setLightbox(i)}
              data-cursor="VIEW"
              aria-label={`${t(club.name, locale)} — ${i + 1}`}
              className={`group relative overflow-hidden rounded-[20px] ${i === 0 ? "col-span-2 row-span-2" : ""} ${i === 3 ? "md:col-span-2" : ""}`}
            >
              <div data-gal className="absolute inset-x-0 -bottom-[6%] -top-[6%]">
                <Image src={src} alt="" fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover transition-[scale] duration-[1.1s] ease-[var(--ease-out-expo)] group-hover:scale-105" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className={`${club.lady ? "bg-lady-500" : "bg-red-500"} py-16 text-white`}>
        <div className="container-x flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <p>
            <span className="font-display block text-[clamp(30px,4.4vw,64px)]">{c.ctaTitle}</span>
            <span className="font-accent block text-[clamp(44px,6vw,96px)] text-ink-950">{c.ctaAccent}</span>
          </p>
          <Button href={`/${locale}/clubs/${club.slug}#trial`} onClick={(e) => onAnchor(e, `/${locale}/clubs/${club.slug}#trial`)} variant="light">
            {dict.hero.cta}
          </Button>
        </div>
      </section>

      {lightbox !== null && (
        <div role="dialog" aria-modal="true" aria-label={t(club.name, locale)} className="fixed inset-0 z-[85] flex items-center justify-center bg-ink-950/95 p-4 backdrop-blur-md" onClick={() => setLightbox(null)}>
          <div className="relative h-[80vh] w-full max-w-[1100px]" onClick={(e) => e.stopPropagation()}>
            <Image src={club.gallery[lightbox]} alt="" fill sizes="100vw" className="object-contain" />
          </div>
          <button type="button" autoFocus onClick={() => setLightbox(null)} aria-label={dict.common.close} className="absolute right-5 top-5 grid h-12 w-12 place-items-center rounded-full bg-white/10">
            <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="2" /></svg>
          </button>
          {[-1, 1].map((d) => (
            <button
              key={d}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightbox((i) => (i === null ? i : (i + d + club.gallery.length) % club.gallery.length));
              }}
              aria-label={d < 0 ? "Previous" : "Next"}
              className={`absolute top-1/2 grid h-14 w-14 -translate-y-1/2 place-items-center rounded-full bg-white/10 ${d < 0 ? "left-4" : "right-4"}`}
            >
              <svg viewBox="0 0 18 12" className={`h-3 w-[18px] ${d < 0 ? "rotate-180" : ""}`} fill="none" aria-hidden="true"><path d="M0 6H16M11 1L16 6L11 11" stroke="currentColor" strokeWidth="1.8" /></svg>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
