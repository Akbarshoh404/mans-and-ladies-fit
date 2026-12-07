"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { Scene3D, newInteraction, type Interaction } from "@/components/three/Scene3D";
import { faq, socials, t } from "@/lib/data";
import { gsap, MQ, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { revealSection } from "@/lib/reveal";

const KettlebellScene = dynamic(() => import("@/components/three/KettlebellScene"), { ssr: false });

export function Faq() {
  const { dict, locale } = useI18n();
  const root = useRef<HTMLElement>(null);
  const ix = useRef<Interaction>(newInteraction());
  const [open, setOpen] = useState(0);

  useGSAP(
    () => {
      const off = revealSection(root.current!);
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        ScrollTrigger.create({ trigger: root.current, start: "top bottom", end: "bottom top", scrub: true, onUpdate: (s) => ix.current.setProgress(s.progress) });
      });
      return () => {
        off();
        mm.revert();
      };
    },
    { scope: root },
  );

  return (
    <section ref={root} id="faq" className="container-x scroll-mt-4 py-24 lg:py-32" aria-labelledby="faq-title">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)]">
        <div className="flex flex-col gap-8">
          <SectionHeading index={13} label={dict.faq.label} title={dict.faq.title} accent={dict.faq.accent} titleClass="!text-[clamp(34px,3.5vw,54px)]" accentClass="!text-[clamp(46px,5vw,76px)]" />
          <div data-reveal className="flex flex-col gap-4 rounded-[24px] bg-red-500 p-7">
            <p className="font-display text-[26px]">{dict.faq.unsure.t}</p>
            <p className="text-[15px]">{dict.faq.unsure.s}</p>
            <Button href={socials.telegram} variant="light" size="sm" className="w-fit">
              {dict.faq.unsure.cta}
            </Button>
          </div>
          <div className="relative mx-auto hidden aspect-square w-full max-w-[380px] lg:block">
            <div className="pointer-events-none absolute inset-[10%] rounded-full bg-[radial-gradient(circle,rgba(227,20,27,0.3),transparent_68%)]" aria-hidden="true" />
            <Scene3D interaction={ix} fallback="/img/gen/kettlebell.png" fallbackAlt="Kettlebell" camera={{ position: [0, 0.3, 5.4], fov: 34 }} className="h-full w-full" sizes="380px">
              <KettlebellScene />
            </Scene3D>
          </div>
        </div>
        <ul className="flex flex-col" data-reveal>
          {faq.map((item, i) => {
            const isOpen = open === i;
            const id = `faq-${i}`;
            return (
              <li key={i} className="border-b border-white/10">
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={id}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    className="flex w-full items-center justify-between gap-6 py-6 text-left"
                  >
                    <span className={`font-display text-[clamp(16px,1.5vw,20px)] uppercase transition-colors ${isOpen ? "text-bone-50" : "text-bone-200"}`}>{t(item.q, locale)}</span>
                    <span className={`keycap grid h-11 w-11 shrink-0 place-items-center rounded-full text-[20px] transition-[transform,background-color] duration-500 ${isOpen ? "rotate-45 bg-red-500" : "bg-white/[0.08]"}`} aria-pressed={isOpen} aria-hidden="true">
                      +
                    </span>
                  </button>
                </h3>
                <div id={id} role="region" className="grid transition-[grid-template-rows] duration-500 ease-[var(--ease-out-expo)] [perspective:800px]" style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}>
                  <div className="overflow-hidden">
                    <div
                      className="mb-6 origin-top rounded-2xl bg-gradient-to-b from-ink-950 via-ink-800 to-[#1e1e22] px-6 py-5 text-[16px] leading-[1.6] text-bone-200 shadow-[inset_0_10px_14px_-6px_rgba(0,0,0,0.8)] ring-1 ring-white/[0.06] transition-[transform,opacity] duration-500 ease-[var(--ease-out-expo)]"
                      style={{ transform: isOpen ? "rotateX(0deg)" : "rotateX(-70deg)", opacity: isOpen ? 1 : 0 }}
                    >
                      {t(item.a, locale)}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
