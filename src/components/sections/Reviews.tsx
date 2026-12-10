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
    <section ref={root} className="screen container-x justify-between" aria-labelledby="reviews-label">
      <p id="reviews-label" className="label section-label" data-reveal>
        <span className="mr-3 tabular">( 12 )</span>
        {dict.reviews.label}
      </p>
      <div className="mt-[clamp(12px,2.4vh,40px)] grid gap-10 lg:grid-cols-[1.6fr_1fr] lg:items-center lg:gap-12">
        <figure>
          <span className="font-accent block text-[clamp(80px,14vh,140px)] leading-[0.6] text-red-500" aria-hidden="true">“</span>
          <blockquote data-quote className="font-accent text-[clamp(30px,min(4.4vw,6.6vh),64px)] leading-[0.98]">
            {dict.reviews.main}
          </blockquote>
          <figcaption className="mt-[clamp(14px,3vh,32px)] flex items-center gap-4" data-reveal>
            <span className="font-display grid h-12 w-12 place-items-center rounded-full bg-red-500 text-[18px]">V</span>
            <span>
              <span className="label block !text-[12px]">{dict.reviews.mainAuthor}</span>
              <span className="text-[13px] text-ink-400">{dict.reviews.mainSource}</span>
            </span>
          </figcaption>
        </figure>
        <ul className="flex flex-col gap-[clamp(8px,1.6vh,16px)]" data-reveal-stagger>
          {badges.map((b) => (
            <li key={b.s} className="card flex items-center gap-5 px-6 py-[clamp(10px,2vh,20px)]">
              <span className="font-display tabular text-[clamp(34px,5.4vh,48px)] leading-none">{b.n}</span>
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
      <ul className="mt-[clamp(16px,3.4vh,56px)] grid gap-4 sm:grid-cols-2 lg:grid-cols-4" data-reveal-stagger>
        {reviews.map((r) => (
          <li key={r.a} className="card flex flex-col justify-between gap-[clamp(10px,2vh,20px)] p-[clamp(16px,2.6vh,24px)]">
            <p className="text-[clamp(13px,1.9vh,16px)] leading-[1.5] text-bone-200">“{t(r.q, locale)}”</p>
            <p className="label !text-[10px] text-ink-400">{r.a}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
