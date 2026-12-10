"use client";

import Image from "next/image";
import { useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAnchorNav } from "@/components/layout/Nav";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { coaches, socials, t } from "@/lib/data";
import { gsap, useGSAP } from "@/lib/gsap";
import { revealSection } from "@/lib/reveal";

/** Drag-to-scroll carousel (native scroll-snap on touch, mouse drag on desktop). */
export function Coaches() {
  const { dict, locale } = useI18n();
  const onAnchor = useAnchorNav();
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  useGSAP(() => revealSection(root.current!), { scope: root });

  const scrollBy = (dir: number) => track.current?.scrollBy({ left: dir * (track.current.clientWidth * 0.7), behavior: "smooth" });

  return (
    <section ref={root} id="coaches" className="screen" aria-labelledby="coaches-title">
      <div className="container-x flex items-end justify-between gap-6">
        <SectionHeading index={10} label={dict.coaches.label} title={dict.coaches.title} accent={dict.coaches.accent} layout="row" />
        <div className="hidden gap-2 sm:flex">
          {[-1, 1].map((d) => (
            <button key={d} type="button" onClick={() => scrollBy(d)} aria-label={d < 0 ? "Previous" : "Next"} className={`grid h-14 w-14 place-items-center rounded-full ${d > 0 ? "bg-red-500" : "border border-white/20"}`}>
              <svg viewBox="0 0 18 12" className={`h-3 w-[18px] ${d < 0 ? "rotate-180" : ""}`} fill="none" aria-hidden="true">
                <path d="M0 6H16M11 1L16 6L11 11" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <div
        ref={track}
        data-cursor={dict.coaches.drag}
        className="no-scrollbar screen-fill mt-[clamp(18px,3.6vh,48px)] flex snap-x snap-mandatory gap-5 overflow-x-auto px-[var(--gutter)] pb-2 [scroll-padding-inline:var(--gutter)]"
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !track.current) return;
          drag.current = { x: e.clientX, left: track.current.scrollLeft, moved: false };
          track.current.style.scrollSnapType = "none";
        }}
        onPointerMove={(e) => {
          if (!drag.current || !track.current) return;
          const dx = e.clientX - drag.current.x;
          if (Math.abs(dx) > 4) drag.current.moved = true;
          track.current.scrollLeft = drag.current.left - dx;
        }}
        onPointerUp={() => {
          if (track.current) track.current.style.scrollSnapType = "";
          drag.current = null;
        }}
        onPointerLeave={() => {
          if (track.current) track.current.style.scrollSnapType = "";
          drag.current = null;
        }}
        onClickCapture={(e) => {
          if (drag.current?.moved) e.preventDefault();
        }}
      >
        <div className="flex h-full gap-5" data-reveal-stagger>
          {coaches.map((c) => (
            <article
              key={c.id}
              className="group relative h-[min(480px,64svh)] w-[300px] shrink-0 snap-start overflow-hidden rounded-[28px] sm:w-[340px] lg:aspect-[340/480] lg:h-full lg:w-auto"
              onPointerMove={(e) => {
                if (e.pointerType !== "mouse") return;
                const r = e.currentTarget.getBoundingClientRect();
                gsap.to(e.currentTarget, { rotateY: ((e.clientX - r.left) / r.width - 0.5) * 8, rotateX: -((e.clientY - r.top) / r.height - 0.5) * 8, transformPerspective: 900, duration: 0.5 });
              }}
              onPointerLeave={(e) => gsap.to(e.currentTarget, { rotateX: 0, rotateY: 0, duration: 0.7 })}
            >
              <Image src={c.img} alt={dict.coaches.roles[c.role]} fill sizes="340px" draggable={false} className="object-cover transition-[scale] duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-b from-transparent via-ink-950/10 to-ink-950/95" />
              <span className={`label absolute left-5 top-5 rounded-full px-3 py-1.5 !text-[10px] text-white ${c.lady ? "bg-lady-500" : "bg-red-500"}`}>{c.lady ? dict.common.ladyFit : dict.common.menFit}</span>
              <div className="absolute inset-x-6 bottom-6">
                <p className="font-display text-[24px]">{dict.coaches.roles[c.role].toUpperCase()}</p>
                <p className="mt-1.5 text-[14px] text-bone-200">{t(c.club, locale)}</p>
                <a href={`/${locale}#booking`} onClick={(e) => onAnchor(e, `/${locale}#booking`)} className={`label mt-4 inline-block !text-[11px] ${c.lady ? "text-lady-500" : "text-red-500"}`}>
                  {dict.coaches.book} →
                </a>
              </div>
            </article>
          ))}
          <article className="flex h-[min(480px,64svh)] w-[300px] shrink-0 snap-start flex-col justify-between rounded-[28px] border border-dashed border-white/20 p-7 sm:w-[340px] lg:aspect-[340/480] lg:h-full lg:w-auto">
            <span className="font-accent text-[64px] text-red-500">+</span>
            <div>
              <p className="font-display text-[26px] leading-tight">{dict.coaches.join.t}</p>
              <p className="mt-3 text-[15px] text-bone-200">{dict.coaches.join.s}</p>
              <Button href={socials.telegram} variant="ghost" size="sm" className="mt-6">
                {dict.coaches.join.cta}
              </Button>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
