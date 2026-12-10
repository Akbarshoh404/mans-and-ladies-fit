"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAnchorNav } from "@/components/layout/Nav";
import { whenReady } from "@/components/layout/Preloader";
import { Button } from "@/components/ui/Button";
import { Scene3D, newInteraction, type Interaction } from "@/components/three/Scene3D";
import { gsap, MQ, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";

const DumbbellScene = dynamic(() => import("@/components/three/DumbbellScene"), { ssr: false });

export function Hero() {
  const { dict, locale } = useI18n();
  const onAnchor = useAnchorNav();
  const root = useRef<HTMLElement>(null);
  const ix = useRef<Interaction>(newInteraction());

  useGSAP(
    () => {
      const el = root.current!;
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        const split = SplitText.create(el.querySelector("[data-hero-title]"), { type: "words,chars", mask: "chars", wordsClass: "inline-block whitespace-nowrap" });
        gsap.set(split.chars, { yPercent: 110 });
        gsap.set("[data-hero-fade]", { autoAlpha: 0, y: 24 });
        gsap.set("[data-hero-accent]", { clipPath: "inset(0 100% 0 0)" });
        gsap.set("[data-hero-3d]", { autoAlpha: 0, scale: 0.92 });
        const intro = () => {
          // masks clip the overhang of the wide display glyphs: drop the split once the intro is done
          const tl = gsap.timeline({ defaults: { ease: "expo.out" }, onComplete: () => split.revert() });
          tl.to(split.chars, { yPercent: 0, duration: 1.2, stagger: 0.045 })
            .to("[data-hero-accent]", { clipPath: "inset(0 0% 0 0)", duration: 1.1, ease: "expo.inOut" }, 0.35)
            .to("[data-hero-3d]", { autoAlpha: 1, scale: 1, duration: 1.6 }, 0.2)
            .to("[data-hero-fade]", { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07 }, 0.55);
        };
        const off = whenReady(intro);

        // Scroll: dumbbell progress + headline parallax + scroll ring.
        ScrollTrigger.create({
          trigger: el,
          start: "top top",
          end: "bottom top",
          scrub: true,
          onUpdate: (self) => {
            ix.current.setProgress(self.progress);
            // scrolling flicks the dumbbell
            ix.current.nudge(gsap.utils.clamp(-0.04, 0.04, self.getVelocity() / 60000));
          },
        });
        gsap.to("[data-hero-title-wrap]", { yPercent: -35, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
        gsap.to("[data-hero-glow]", { scale: 1.4, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: true } });
        return () => {
          off();
          split.revert();
        };
      });
      // Scroll ring tracks the whole page.
      const ring = el.querySelector<SVGCircleElement>("[data-ring]");
      if (ring) {
        const len = 2 * Math.PI * 46;
        ring.style.strokeDasharray = `${len}`;
        ScrollTrigger.create({
          start: 0,
          end: "max",
          onUpdate: (self) => {
            ring.style.strokeDashoffset = `${len * (1 - self.progress)}`;
          },
        });
        ring.style.strokeDashoffset = `${len}`;
      }
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      className="screen isolate overflow-hidden !pb-0"
      aria-labelledby="hero-title"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - r.left) / r.width) * 2 - 1;
        const y = ((e.clientY - r.top) / r.height) * 2 - 1;
        ix.current.pointer(x, y);
        // headline and glow drift against the pointer for depth
        gsap.to("[data-hero-depth]", { x: -x * 18, y: -y * 10, duration: 1.2, ease: "power3.out", overwrite: "auto" });
        gsap.to("[data-hero-glow]", { xPercent: x * 6, yPercent: y * 6, duration: 1.6, ease: "power3.out", overwrite: "auto" });
      }}
      onPointerLeave={() => {
        ix.current.pointer(0, 0);
        gsap.to("[data-hero-depth]", { x: 0, y: 0, duration: 1.2, ease: "power3.out" });
      }}
    >
      {/* LED grid */}
      <div className="pointer-events-none absolute inset-0 -z-10 hidden lg:block" aria-hidden="true">
        {Array.from({ length: 7 }).map((_, i) => (
          <span key={i} className="absolute top-0 h-full w-px bg-white/[0.035]" style={{ left: `calc(var(--gutter) + ${(i * 100) / 6}% - ${(i * 2 * 64) / 6}px)` }} />
        ))}
      </div>
      <div data-hero-glow className="pointer-events-none absolute right-[-15%] top-[2%] -z-10 aspect-square w-[85vw] max-w-[1100px] rounded-full bg-[radial-gradient(circle,rgba(227,20,27,0.5)_0%,rgba(227,20,27,0.16)_42%,rgba(227,20,27,0)_70%)] lg:right-[-8%]" aria-hidden="true" />

      <div className="container-x relative flex flex-1 flex-col">
        <div className="flex items-start justify-between gap-6">
          <p data-hero-fade className="chip label !text-[11px] text-bone-200">
            <span className="pulse-dot h-2 w-2 rounded-full bg-red-500 text-red-500" />
            {dict.hero.pill}
          </p>
          <p data-hero-fade className="label hidden !text-[11px] text-ink-400 lg:block">41.2828° N · 69.3368° E — Tashkent</p>
        </div>

        <div data-hero-title-wrap className="pointer-events-none relative z-10 mt-[clamp(16px,3vh,40px)]">
          <div data-hero-depth>
          <h1 id="hero-title" className="sr-only">
            Men’s Fit & Lady Fit — {dict.hero.line} {dict.hero.accent}
          </h1>
          <p data-hero-title aria-hidden="true" className="font-display text-[clamp(52px,min(13.4vw,19vh),214px)] leading-[0.9] text-bone-50">
            {dict.hero.line}
          </p>
          <p data-hero-accent aria-hidden="true" className="font-accent relative z-10 -mt-[0.06em] ml-[0.06em] text-[clamp(50px,min(11vw,15.6vh),176px)] text-red-500 lg:ml-[33%]">
            {dict.hero.accent}
          </p>
          </div>
        </div>

        {/* 3D dumbbell */}
        <div data-hero-3d className="relative -mx-[var(--gutter)] -mt-6 h-[54vw] max-h-[460px] min-h-[260px] lg:absolute lg:inset-x-auto lg:right-0 lg:top-[8%] lg:mx-0 lg:mt-0 lg:h-[78%] lg:max-h-none lg:w-[72%]">
          <Scene3D
            interaction={ix}
            draggable
            globalPointer
            kickOnClick
            cursor="DRAG"
            fallback="/img/gen/dumbbell.png"
            fallbackAlt="Hex dumbbell"
            camera={{ position: [0, 0.2, 6.2], fov: 34 }}
            className="h-full w-full"
            sizes="(min-width: 1024px) 72vw, 100vw"
          >
            <DumbbellScene />
          </Scene3D>
          <span data-hero-fade className="chip label pointer-events-none absolute bottom-[6%] right-[8%] !text-[10px] text-bone-50 backdrop-blur-md">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-red-500" fill="none" aria-hidden="true">
              <path d="M21 12a9 9 0 1 1-3-6.7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M21 4v5h-5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {dict.hero.drag}
          </span>
        </div>

        <div className="pointer-events-none relative z-10 mt-auto grid gap-[clamp(16px,3vh,32px)] pb-[clamp(20px,4.4vh,56px)] pt-4 lg:grid-cols-[minmax(0,460px)_1fr] lg:items-end [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
          <div>
            <p data-hero-fade className="max-w-[440px] text-[clamp(15px,2.1vh,19px)] leading-[1.6] text-bone-200">
              {dict.hero.body}
            </p>
            <div data-hero-fade className="mt-[clamp(16px,3vh,28px)] flex flex-wrap gap-3">
              <Button href={`/${locale}#trial`} onClick={(e) => onAnchor(e, `/${locale}#trial`)}>
                {dict.hero.cta}
              </Button>
              <Button href={`/${locale}#clubs`} onClick={(e) => onAnchor(e, `/${locale}#clubs`)} variant="ghost">
                {dict.hero.ghost}
              </Button>
            </div>
          </div>
          <div className="flex items-end justify-between gap-6 lg:justify-end lg:gap-12">
            <dl data-hero-fade className="flex shrink-0 gap-7 sm:gap-12">
              {[
                ["9.9", dict.hero.stat1],
                ["2.5K+", dict.hero.stat2],
                ["06:00", dict.hero.stat3],
              ].map(([n, l]) => (
                <div key={l} className="flex flex-col-reverse gap-1.5">
                  <dt className="label !text-[10px] text-ink-400 sm:!text-[11px]">{l}</dt>
                  <dd className="font-display tabular text-[clamp(28px,3.6vw,54px)] leading-none">{n}</dd>
                </div>
              ))}
            </dl>
            <div data-hero-fade className="relative hidden h-[104px] w-[104px] shrink-0 place-items-center sm:grid" aria-hidden="true">
              <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
                <circle cx="50" cy="50" r="46" fill="none" stroke="rgba(245,242,237,0.16)" strokeWidth="1.2" />
                <circle data-ring cx="50" cy="50" r="46" fill="none" stroke="#E3141B" strokeWidth="1.8" />
              </svg>
              <span className="label !text-[10px]">{dict.hero.scroll}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
