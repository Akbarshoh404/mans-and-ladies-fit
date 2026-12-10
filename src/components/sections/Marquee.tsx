"use client";

import { useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { gsap, MQ, ScrollTrigger, useGSAP } from "@/lib/gsap";

function Row({ items, star }: { items: string[]; star: string }) {
  return (
    <div className="flex shrink-0 items-center">
      {items.map((t, i) => (
        <span key={i} className="flex items-center">
          <span className="px-8 lg:px-10">{t}</span>
          <span className={star}>✦</span>
        </span>
      ))}
    </div>
  );
}

/** Two tilted slogan bands looping in opposite directions; speed and lean follow scroll velocity. */
export function Marquee({ className = "" }: { className?: string }) {
  const { dict } = useI18n();
  const root = useRef<HTMLDivElement>(null);
  const items = dict.marquee;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        const front = gsap.to("[data-track='front']", { xPercent: -50, duration: 38, ease: "none", repeat: -1 });
        const back = gsap.fromTo("[data-track='back']", { xPercent: -50 }, { xPercent: 0, duration: 55, ease: "none", repeat: -1 });
        const skew = gsap.quickTo("[data-skew]", "skewX", { duration: 0.6, ease: "power3" });
        let boost = 1;
        const st = ScrollTrigger.create({
          trigger: root.current,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => {
            const v = self.getVelocity();
            boost = 1 + Math.min(Math.abs(v) / 900, 4);
            skew(gsap.utils.clamp(-4, 4, v / -400));
          },
        });
        const tick = () => {
          boost += (1 - boost) * 0.05;
          front.timeScale(boost);
          back.timeScale(boost);
        };
        gsap.ticker.add(tick);
        return () => {
          gsap.ticker.remove(tick);
          st.kill();
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div ref={root} className={`relative h-[150px] overflow-hidden sm:h-[190px] ${className}`} role="presentation">
      <div className="absolute left-[-10%] top-[34%] w-[120%] rotate-[3deg] bg-ink-800" aria-hidden="true">
        <div data-skew>
          <div data-track="back" className="marquee-track font-display py-3 text-[clamp(22px,3.1vw,44px)] text-ink-500 sm:py-4">
            <Row items={items} star="text-ink-500" />
            <Row items={items} star="text-ink-500" />
          </div>
        </div>
      </div>
      <div className="absolute left-[-10%] top-[30%] w-[120%] -rotate-[2.5deg] bg-red-500 shadow-[0_20px_60px_-20px_rgba(227,20,27,0.6)]">
        <div data-skew>
          <div data-track="front" className="marquee-track font-display py-3.5 text-[clamp(24px,3.5vw,50px)] text-bone-50 sm:py-5">
            <Row items={items} star="text-ink-950" />
            <Row items={items} star="text-ink-950" />
          </div>
        </div>
      </div>
    </div>
  );
}
