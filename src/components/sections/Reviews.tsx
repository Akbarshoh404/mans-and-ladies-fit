"use client";

import { useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { clubs, reviews, t } from "@/lib/data";
import { gsap, MQ, SplitText, useGSAP } from "@/lib/gsap";
import { revealSection } from "@/lib/reveal";

export function Reviews() {
  const { dict, locale } = useI18n();
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const off = revealSection(root.current!);
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        const split = SplitText.create("[data-quote]", { type: "words" });
        gsap.from(split.words, { opacity: 0.12, duration: 0.6, stagger: 0.035, ease: "none", scrollTrigger: { trigger: "[data-quote]", start: "top 80%", end: "bottom 45%", scrub: true } });
        return () => split.revert();
      });
      return () => {
        off();
        mm.revert();
      };
    },
    { scope: root, dependencies: [locale] },
  );

  const badges = [
    { n: "9.9", s: `1Fit · ${t(clubs[0].name, locale)}`, c: 728 },
    { n: "9.7", s: `1Fit · ${t(clubs[1].name, locale)}`, c: 918 },
    { n: "4.7", s: "Yandex Maps", c: 14 },
  ];

  return (
    <section ref={root} className="container-x py-24 lg:py-32" aria-labelledby="reviews-label">
      <p id="reviews-label" className="label section-label" data-reveal>
        <span className="mr-3 tabular">( 12 )</span>
        {dict.reviews.label}
      </p>
      <div className="mt-10 grid gap-12 lg:grid-cols-[1.6fr_1fr] lg:items-center">
        <figure>
          <span className="font-accent block text-[140px] leading-[0.6] text-red-500" aria-hidden="true">“</span>
          <blockquote data-quote className="font-accent text-[clamp(34px,4.4vw,64px)] leading-[0.98]">
            {dict.reviews.main}
          </blockquote>
          <figcaption className="mt-8 flex items-center gap-4" data-reveal>
            <span className="font-display grid h-12 w-12 place-items-center rounded-full bg-red-500 text-[18px]">V</span>
            <span>
              <span className="label block !text-[12px]">{dict.reviews.mainAuthor}</span>
              <span className="text-[13px] text-ink-400">{dict.reviews.mainSource}</span>
            </span>
          </figcaption>
        </figure>
        <ul className="flex flex-col gap-4" data-reveal-stagger>
          {badges.map((b) => (
            <li key={b.s} className="card flex items-center gap-5 px-6 py-5">
              <span className="font-display tabular text-[48px] leading-none">{b.n}</span>
              <span>
                <span className="label block !text-[12px]">{b.s}</span>
                <span className="text-[13px] text-ink-400">
                  <span className="text-amber">★★★★★</span> {b.c} {dict.reviews.ratings}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-reveal-stagger>
        {reviews.map((r) => (
          <li key={r.a} className="card flex flex-col justify-between gap-5 p-6">
            <p className="text-[16px] leading-[1.55] text-bone-200">“{t(r.q, locale)}”</p>
            <p className="label !text-[10px] text-ink-400">{r.a}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
