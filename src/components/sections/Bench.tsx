"use client";

import Image from "next/image";
import { useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAnchorNav } from "@/components/layout/Nav";
import { Button } from "@/components/ui/Button";
import { gsap, MQ, ScrollTrigger, useGSAP } from "@/lib/gsap";

const REPS = 10;

/** Scroll scrubs the press: the bar goes down and up once per rep while the counter climbs to 10. */
export function Bench() {
  const { dict, locale } = useI18n();
  const onAnchor = useAnchorNav();
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const down = el.querySelector<HTMLElement>("[data-down]")!;
      const glow = el.querySelector<HTMLElement>("[data-glow]")!;
      const rep = el.querySelector<HTMLElement>("[data-rep]")!;
      const apply = (p: number) => {
        const phase = p * REPS;
        const d = (1 - Math.cos(phase * Math.PI * 2)) / 2; // 0 top → 1 bottom → 0 top
        down.style.opacity = String(d);
        glow.style.opacity = String(0.25 + (1 - d) * 0.75);
        rep.textContent = String(Math.min(REPS, Math.floor(phase + 0.5) || 1)).padStart(2, "0");
      };
      const mm = gsap.matchMedia();
      mm.add(MQ.desktopMotion, () => {
        ScrollTrigger.create({ trigger: el, start: "top top", end: "+=150%", pin: true, scrub: true, onUpdate: (s) => apply(s.progress) });
        gsap.from("[data-bench-copy] > *", { y: 40, autoAlpha: 0, stagger: 0.08, duration: 1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 70%", once: true } });
      });
      mm.add(MQ.mobileMotion, () => {
        ScrollTrigger.create({ trigger: el, start: "top 60%", end: "bottom 40%", scrub: true, onUpdate: (s) => apply(s.progress) });
      });
      mm.add(MQ.reduced, () => apply(0));
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="coaching" className="relative flex min-h-[100svh] flex-col overflow-hidden bg-ink-950" aria-labelledby="bench-title">
      <div className="absolute inset-0 top-[28%] md:top-[12%]">
        <div data-glow className="absolute inset-0 bg-[radial-gradient(ellipse_at_60%_55%,rgba(227,20,27,0.35),transparent_60%)]" />
        <Image src="/img/gen/bench-up.png" alt="Athlete bench pressing — bar at the top" fill sizes="100vw" className="object-cover object-[65%_50%] mix-blend-screen md:object-contain md:object-right" />
        <div data-down className="absolute inset-0 opacity-0">
          <Image src="/img/gen/bench-down.png" alt="" fill sizes="100vw" className="object-cover object-[65%_50%] mix-blend-screen md:object-contain md:object-right" />
        </div>
      </div>
      <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/60 to-transparent md:via-ink-950/30" aria-hidden="true" />

      <div className="container-x relative z-10 flex flex-1 flex-col justify-between gap-10 pb-16 pt-28 lg:flex-row lg:items-end lg:pb-20 lg:pt-28">
        <div data-bench-copy className="max-w-[560px]">
          <p className="label section-label mb-5">
            <span className="mr-3 tabular">( 05 )</span>
            {dict.bench.label}
          </p>
          <h2 id="bench-title">
            <span className="font-display block text-[clamp(36px,7vw,108px)]">{dict.bench.title}</span>
            <span className="font-accent block text-[clamp(44px,8vw,124px)] text-red-500">{dict.bench.accent}</span>
          </h2>
          <p className="mt-8 max-w-[420px] text-[17px] leading-[1.6] text-bone-200">{dict.bench.body}</p>
          <Button href={`/${locale}#coaches`} onClick={(e) => onAnchor(e, `/${locale}#coaches`)} variant="light" className="mt-8">
            {dict.bench.cta}
          </Button>
        </div>
        <div className="self-end text-right" aria-hidden="true">
          <p className="font-display tabular flex items-baseline justify-end text-[clamp(80px,11vw,190px)] leading-none">
            <span data-rep className="inline-block min-w-[2ch] text-red-500">01</span>
            <span className="text-transparent [-webkit-text-stroke:1.5px_rgba(245,242,237,0.35)]">/{REPS}</span>
          </p>
          <p className="label mt-2 text-ink-400">{dict.bench.reps}</p>
        </div>
      </div>
    </section>
  );
}
