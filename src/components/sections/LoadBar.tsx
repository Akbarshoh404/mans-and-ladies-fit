"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { Scene3D, newInteraction, type Interaction } from "@/components/three/Scene3D";
import { gsap, MQ, ScrollTrigger, useGSAP } from "@/lib/gsap";

const BarbellScene = dynamic(() => import("@/components/three/BarbellScene"), { ssr: false });

/** Pinned scene: plates slide onto the bar, KG counter ticks 0 → 120, zone callouts appear. */
export function LoadBar() {
  const { dict } = useI18n();
  const root = useRef<HTMLElement>(null);
  const ix = useRef<Interaction>(newInteraction());

  useGSAP(
    () => {
      const el = root.current!;
      const kg = el.querySelector<HTMLElement>("[data-kg]")!;
      const callouts = gsap.utils.toArray<HTMLElement>("[data-callout]");
      const dots = gsap.utils.toArray<HTMLElement>("[data-dot]");
      const apply = (p: number) => {
        ix.current.setProgress(p);
        kg.textContent = String(Math.round(Math.min(1, p / 0.95) * 120));
        callouts.forEach((c, i) => c.classList.toggle("is-on", p >= 0.12 + i * 0.22));
        dots.forEach((d, i) => d.classList.toggle("is-on", p >= 0.12 + i * 0.22));
      };
      const mm = gsap.matchMedia();
      mm.add(MQ.desktopMotion, () => {
        ScrollTrigger.create({ trigger: el, start: "top top", end: "+=180%", pin: true, scrub: true, onUpdate: (s) => apply(s.progress) });
      });
      mm.add(MQ.mobileMotion, () => {
        ScrollTrigger.create({ trigger: el, start: "top 70%", end: "bottom 70%", scrub: true, onUpdate: (s) => apply(s.progress) });
      });
      mm.add(MQ.reduced, () => apply(1));
      return () => mm.revert();
    },
    { scope: root },
  );

  const positions = ["lg:left-[6%] lg:top-[38%]", "lg:right-[6%] lg:top-[38%]", "lg:left-[8%] lg:bottom-[16%]", "lg:left-[40%] lg:bottom-[9%]"];

  return (
    <section ref={root} className="relative flex min-h-[100svh] flex-col overflow-hidden py-24 lg:py-0" aria-labelledby="bar-title">
      <div className="container-x relative z-10 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between lg:pt-24">
        <div>
          <p className="label section-label mb-5">
            <span className="mr-3 tabular">( 02 )</span>
            {dict.bar.label}
          </p>
          <h2 id="bar-title" className="flex flex-wrap items-end gap-x-5">
            <span className="font-display text-[clamp(36px,8vw,124px)]">{dict.bar.title}</span>
            <span className="font-accent text-[clamp(44px,8.4vw,128px)] text-red-500">{dict.bar.accent}</span>
          </h2>
        </div>
        <p className="max-w-[420px] text-[17px] leading-[1.6] text-bone-200 lg:mt-12">{dict.bar.body}</p>
      </div>

      <div className="relative -mx-4 mt-6 h-[52vw] min-h-[240px] lg:absolute lg:inset-0 lg:mx-0 lg:mt-0 lg:h-auto">
        <div className="pointer-events-none absolute inset-x-[10%] inset-y-[15%] rounded-[50%] bg-[radial-gradient(ellipse,rgba(227,20,27,0.28),transparent_70%)]" aria-hidden="true" />
        <Scene3D interaction={ix} fallback="/img/gen/barbell.png" fallbackAlt="Olympic barbell loaded with plates" camera={{ position: [0, 0.4, 8.2], fov: 38 }} className="h-full w-full" sizes="100vw">
          <BarbellScene />
        </Scene3D>
      </div>

      <ul className="container-x relative z-10 mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:static lg:mt-0 lg:block">
        {dict.bar.zones.map((z, i) => (
          <li
            key={z.t}
            data-callout
            className={`group chip !gap-3 !rounded-2xl !py-2.5 !pl-2.5 !pr-5 transition-all duration-700 ease-[var(--ease-out-expo)] lg:absolute ${positions[i]} opacity-35 [&.is-on]:translate-y-0 [&.is-on]:opacity-100 lg:translate-y-4 bg-ink-800/80 backdrop-blur-md`}
          >
            <span className="label grid h-8 min-w-9 place-items-center rounded-full bg-ink-700 px-2 !text-[11px] transition-colors group-[.is-on]:bg-red-500">0{i + 1}</span>
            <span className="flex flex-col gap-1">
              <span className="label !text-[11px]">{z.t}</span>
              <span className="text-[13px] text-ink-400">{z.s}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="container-x relative z-10 mt-8 flex items-end justify-between lg:absolute lg:inset-x-0 lg:bottom-10 lg:mt-0">
        <div className="flex gap-2" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} data-dot className="h-1 w-12 origin-left scale-x-50 rounded-full bg-ink-700 transition-[transform,background-color] duration-500 [&.is-on]:scale-x-100 [&.is-on]:bg-red-500" />
          ))}
        </div>
        <div className="text-right">
          <p className="font-display tabular text-[clamp(72px,12vw,190px)] leading-none text-transparent [-webkit-text-stroke:1.5px_rgba(245,242,237,0.35)]" aria-live="off">
            <span data-kg className="inline-block min-w-[3ch] text-right">0</span>
          </p>
          <p className="label mt-1 text-ink-400">{dict.bar.kg}</p>
        </div>
      </div>
    </section>
  );
}
