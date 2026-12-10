"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAnchorNav } from "@/components/layout/Nav";
import { Button } from "@/components/ui/Button";
import { Scene3D, newInteraction, type Interaction } from "@/components/three/Scene3D";
import { gsap, MQ, ScrollTrigger, useGSAP } from "@/lib/gsap";

const BenchScene = dynamic(() => import("@/components/three/BenchScene"), { ssr: false });

const REPS = 10;

/** Pinned 3D bench press: scroll drives the bar through 10 reps while the counter climbs. */
export function Bench() {
  const { dict, locale } = useI18n();
  const onAnchor = useAnchorNav();
  const root = useRef<HTMLElement>(null);
  const ix = useRef<Interaction>(newInteraction());

  // The athlete model (~1 MB) is fetched once the page is idle so it's cached by the time
  // this section scrolls into view.
  useEffect(() => {
    const start = () => void fetch("/models/athlete.glb").catch(() => {});
    if ("requestIdleCallback" in window) {
      const id = requestIdleCallback(start, { timeout: 4000 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(start, 2000);
    return () => clearTimeout(id);
  }, []);

  useGSAP(
    () => {
      const el = root.current!;
      const rep = el.querySelector<HTMLElement>("[data-rep]")!;
      const ticks = gsap.utils.toArray<HTMLElement>("[data-tick]");
      const fill = el.querySelector<HTMLElement>("[data-depth]")!;
      const glow = el.querySelector<HTMLElement>("[data-glow]")!;
      const apply = (p: number) => {
        ix.current.setProgress(p);
        const phase = p * REPS;
        const n = Math.min(REPS, Math.max(1, Math.floor(phase + 0.5)));
        const down = (1 - Math.cos(phase * Math.PI * 2)) / 2;
        rep.textContent = String(n).padStart(2, "0");
        ticks.forEach((t, i) => t.classList.toggle("is-on", i < Math.floor(phase + 0.5)));
        fill.style.transform = `scaleY(${down})`;
        glow.style.opacity = String(0.45 + (1 - down) * 0.55);
      };
      const mm = gsap.matchMedia();
      mm.add(MQ.desktopMotion, () => {
        ScrollTrigger.create({ trigger: el, start: "top top", end: "+=220%", pin: true, scrub: 0.6, onUpdate: (s) => apply(s.progress) });
        gsap.from("[data-bench-copy] > *", { y: 40, autoAlpha: 0, stagger: 0.08, duration: 1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 70%", once: true } });
      });
      mm.add(MQ.mobileMotion, () => {
        ScrollTrigger.create({ trigger: el, start: "top 70%", end: "bottom 30%", scrub: 0.4, onUpdate: (s) => apply(s.progress) });
      });
      mm.add(MQ.reduced, () => apply(0));
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="coaching" className="screen overflow-hidden bg-ink-950" aria-labelledby="bench-title">
      {/* stage */}
      <div className="absolute inset-x-0 bottom-0 top-[34%] md:inset-y-0 md:left-[28%] md:right-0">
        <div data-glow className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_55%_60%,rgba(227,20,27,0.38),transparent_62%)]" aria-hidden="true" />
        {/* LED chevrons from the club ceiling */}
        <div className="pointer-events-none absolute inset-x-[10%] top-[6%] hidden h-24 opacity-60 md:block" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span key={i} className="absolute left-1/2 h-px w-[46%] origin-left bg-gradient-to-r from-white/50 to-transparent" style={{ top: i * 26, transform: "rotate(14deg)" }} />
          ))}
          {[0, 1, 2].map((i) => (
            <span key={i} className="absolute right-1/2 h-px w-[46%] origin-right bg-gradient-to-l from-white/50 to-transparent" style={{ top: i * 26, transform: "rotate(-14deg)" }} />
          ))}
        </div>
        <Scene3D
          interaction={ix}
          draggable
          shadows
          cursor="DRAG"
          fallback="/img/gen/bench-up.png"
          fallbackAlt="Athlete bench pressing a loaded barbell"
          camera={{ position: [0, 0.35, 4.6], fov: 34 }}
          className="h-full w-full"
          sizes="(min-width: 768px) 72vw, 100vw"
        >
          <BenchScene />
        </Scene3D>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink-950 via-ink-950/40 to-transparent md:bg-gradient-to-r md:from-ink-950 md:via-ink-950/50 md:to-transparent md:via-35%" aria-hidden="true" />

      <div className="container-x pointer-events-none relative z-10 flex flex-1 flex-col justify-between gap-8 md:flex-row md:items-end">
        <div data-bench-copy className="pointer-events-auto max-w-[540px] md:self-center">
          <p className="label section-label mb-5">
            <span className="mr-3 tabular">( 05 )</span>
            {dict.bench.label}
          </p>
          <h2 id="bench-title">
            <span className="font-display h-title block">{dict.bench.title}</span>
            <span className="font-accent h-accent block text-red-500">{dict.bench.accent}</span>
          </h2>
          <p className="mt-[clamp(16px,3vh,32px)] max-w-[420px] text-[clamp(15px,1.9vh,17px)] leading-[1.6] text-bone-200">{dict.bench.body}</p>
          <Button href={`/${locale}#coaches`} onClick={(e) => onAnchor(e, `/${locale}#coaches`)} variant="light" className="mt-[clamp(16px,3vh,32px)]">
            {dict.bench.cta}
          </Button>
        </div>

        <div className="flex items-end gap-5 self-end md:gap-6" aria-hidden="true">
          {/* depth gauge: fills as the bar descends */}
          <div className="relative mb-2 hidden h-[clamp(90px,16vh,150px)] w-1.5 overflow-hidden rounded-full bg-white/10 md:block">
            <span data-depth className="absolute inset-0 origin-top scale-y-0 rounded-full bg-red-500" />
          </div>
          <div className="text-right">
            <p className="font-display tabular flex items-baseline justify-end text-[clamp(64px,min(11vw,17vh),180px)] leading-none">
              <span data-rep className="inline-block min-w-[2ch] text-red-500">01</span>
              <span className="text-transparent [-webkit-text-stroke:1.5px_rgba(245,242,237,0.35)]">/{REPS}</span>
            </p>
            <div className="mt-3 flex justify-end gap-1.5">
              {Array.from({ length: REPS }).map((_, i) => (
                <span key={i} data-tick className="h-1 w-5 rounded-full bg-white/15 transition-colors duration-300 [&.is-on]:bg-red-500 md:w-7" />
              ))}
            </div>
            <p className="label mt-2 text-ink-400">{dict.bench.reps}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
