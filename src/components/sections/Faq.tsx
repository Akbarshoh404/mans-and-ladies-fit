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

/** One question card: front = number + question, back (flipped in 3D) = the answer. */
function FaqCard({ i, q, a, open, onToggle }: { i: number; q: string; a: string; open: boolean; onToggle: () => void }) {
  const card = useRef<HTMLButtonElement>(null);
  const id = `faq-a-${i}`;

  const onMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse" || !card.current) return;
    const r = card.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    card.current.style.setProperty("--tx", `${x * 10}deg`);
    card.current.style.setProperty("--ty", `${-y * 10}deg`);
    card.current.style.setProperty("--gx", `${(x + 0.5) * 100}%`);
    card.current.style.setProperty("--gy", `${(y + 0.5) * 100}%`);
  };
  const onLeave = () => {
    card.current?.style.setProperty("--tx", "0deg");
    card.current?.style.setProperty("--ty", "0deg");
  };

  return (
    <li data-faq-card className="min-h-[170px] [perspective:1100px] lg:min-h-0">
      <button
        ref={card}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        data-cursor={open ? "×" : "?"}
        className="group relative block h-full w-full text-left [transform-style:preserve-3d] [transition:transform_0.5s_var(--ease-out-expo)]"
        style={{ transform: "rotateY(var(--tx, 0deg)) rotateX(var(--ty, 0deg))" }}
      >
        <span className="absolute inset-0 [transform-style:preserve-3d] [transition:transform_0.8s_var(--ease-in-out-quart)]" style={{ transform: `rotateY(${open ? 180 : 0}deg)` }}>
        {/* front */}
        <span className="card absolute inset-0 flex flex-col justify-between overflow-hidden p-[clamp(14px,2.2vh,22px)] transition-colors duration-300 [backface-visibility:hidden] group-hover:border-white/20" aria-hidden={open}>
          <span className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 [background:radial-gradient(240px_circle_at_var(--gx,50%)_var(--gy,50%),rgba(227,20,27,0.16),transparent_70%)]" />
          <span className="relative flex items-start justify-between gap-3">
            <span className="font-display tabular text-[clamp(22px,3.4vh,34px)] leading-none text-transparent [-webkit-text-stroke:1px_rgba(245,242,237,0.35)]">{String(i + 1).padStart(2, "0")}</span>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/[0.07] text-[18px] transition-[background-color,rotate] duration-500 group-hover:rotate-90 group-hover:bg-red-500">+</span>
          </span>
          <span className="font-display relative text-[clamp(12px,min(1.25vw,2.3vh),19px)] uppercase leading-[1.18] text-bone-50">{q}</span>
        </span>
        {/* back */}
        <span
          id={id}
          role="region"
          aria-hidden={!open}
          className="absolute inset-0 flex flex-col justify-between gap-3 overflow-hidden rounded-[24px] bg-red-500 p-[clamp(14px,2.2vh,22px)] text-white shadow-[0_30px_60px_-24px_rgba(227,20,27,0.7)] [backface-visibility:hidden] [transform:rotateY(180deg)]"
        >
          <span className="label !text-[10px] text-white/75">{q}</span>
          <span className="text-[clamp(13px,1.8vh,15px)] leading-[1.45]">{a}</span>
          <span className="label flex items-center gap-2 !text-[10px] text-ink-950">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-ink-950 text-white">×</span>
          </span>
        </span>
        </span>
      </button>
    </li>
  );
}

export function Faq() {
  const { dict, locale } = useI18n();
  const root = useRef<HTMLElement>(null);
  const ix = useRef<Interaction>(newInteraction());
  const [open, setOpen] = useState<number | null>(0);

  useGSAP(
    () => {
      const off = revealSection(root.current!);
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        ScrollTrigger.create({ trigger: root.current, start: "top bottom", end: "bottom top", scrub: true, onUpdate: (s) => ix.current.setProgress(s.progress) });
        gsap.from("[data-faq-card]", { y: 50, rotateX: -25, autoAlpha: 0, transformPerspective: 900, duration: 1, stagger: { each: 0.06, grid: [3, 3], from: "start" }, ease: "expo.out", scrollTrigger: { trigger: "[data-faq-grid]", start: "top 85%", once: true } });
      });
      return () => {
        off();
        mm.revert();
      };
    },
    { scope: root },
  );

  return (
    <section ref={root} id="faq" className="screen container-x" aria-labelledby="faq-title">
      <div className="screen-fill grid gap-8 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.6fr)] lg:gap-6 xl:gap-8">
        <div className="flex min-h-0 flex-col gap-[clamp(12px,2.4vh,24px)]">
          <SectionHeading index={13} label={dict.faq.label} title={dict.faq.title} accent={dict.faq.accent} titleClass="!text-[clamp(30px,min(3.6vw,6.6vh),58px)]" accentClass="!text-[clamp(38px,min(4.8vw,8.4vh),78px)]" />
          <div className="relative hidden min-h-0 flex-1 lg:block">
            <div className="pointer-events-none absolute inset-[12%] rounded-full bg-[radial-gradient(circle,rgba(227,20,27,0.3),transparent_68%)]" aria-hidden="true" />
            <Scene3D interaction={ix} draggable cursor="SWING" fallback="/img/gen/kettlebell.png" fallbackAlt="Kettlebell" camera={{ position: [0, 0.15, 6.8], fov: 34 }} className="h-full w-full" sizes="380px">
              <KettlebellScene />
            </Scene3D>
          </div>
          <div data-reveal className="flex shrink-0 flex-col gap-3 rounded-[24px] bg-red-500 p-[clamp(16px,2.6vh,26px)]">
            <p className="font-display text-[clamp(20px,3vh,26px)]">{dict.faq.unsure.t}</p>
            <p className="text-[14px]">{dict.faq.unsure.s}</p>
            <Button href={socials.telegram} variant="light" size="sm" className="w-fit">
              {dict.faq.unsure.cta}
            </Button>
          </div>
        </div>

        <ul data-faq-grid className="grid min-h-0 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-3">
          {faq.map((item, i) => (
            <FaqCard key={i} i={i} q={t(item.q, locale)} a={t(item.a, locale)} open={open === i} onToggle={() => setOpen(open === i ? null : i)} />
          ))}
        </ul>
      </div>
    </section>
  );
}
