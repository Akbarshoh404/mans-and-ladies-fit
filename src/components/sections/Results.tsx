"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAnchorNav } from "@/components/layout/Nav";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { stories, t } from "@/lib/data";
import { gsap, MQ, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { revealSection } from "@/lib/reveal";

/** Before/after: the source images are side-by-side composites; each layer shows one half. */
function Compare({ img, pos, setPos, labels }: { img: string; pos: number; setPos: (v: number) => void; labels: { before: string; after: string; drag: string } }) {
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const fromEvent = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    setPos(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
  };
  return (
    <div
      ref={box}
      className="relative aspect-[768/864] w-full touch-pan-y select-none overflow-hidden rounded-[24px] bg-ink-900 sm:aspect-[4/3.6] lg:aspect-auto lg:h-full"
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        fromEvent(e);
      }}
      onPointerMove={(e) => dragging.current && fromEvent(e)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
      data-cursor={labels.drag}
    >
      <Image src={img} alt={labels.after} fill sizes="(min-width:1024px) 55vw, 100vw" className="object-cover object-right" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <Image src={img} alt={labels.before} fill sizes="(min-width:1024px) 55vw, 100vw" className="object-cover object-left" />
        <div className="absolute inset-0 bg-ink-950/20" />
      </div>
      <span className="label absolute left-5 top-5 rounded-full bg-bone-50 px-3 py-1.5 !text-[10px] text-ink-950">{labels.before}</span>
      <span className="label absolute right-5 top-5 rounded-full bg-red-500 px-3 py-1.5 !text-[10px] text-white">{labels.after}</span>
      <div className="absolute inset-y-0 w-[2px] -translate-x-1/2 bg-bone-50" style={{ left: `${pos}%` }}>
        <button
          type="button"
          role="slider"
          aria-label={`${labels.before} / ${labels.after}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setPos(Math.max(0, pos - 5));
            if (e.key === "ArrowRight") setPos(Math.min(100, pos + 5));
          }}
          className="absolute left-1/2 top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-bone-50 text-ink-950 shadow-[0_10px_30px_rgba(0,0,0,0.45)]"
        >
          <svg viewBox="0 0 26 14" className="h-3.5 w-6" fill="none" aria-hidden="true">
            <path d="M7 1L1 7L7 13M19 1L25 7L19 13" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export function Results() {
  const { dict, locale } = useI18n();
  const kgUnit = locale === "ru" ? "КГ" : "KG";
  const onAnchor = useAnchorNav();
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [pos, setPosState] = useState(50);
  const posObj = useRef({ v: 50 });
  const setPos = useCallback((v: number) => {
    posObj.current.v = v;
    setPosState(v);
  }, []);
  const story = stories[active];
  const swipe = useRef<number | null>(null);

  const go = (i: number) => {
    setActive((i + stories.length) % stories.length);
    setFlipped(false);
  };

  useGSAP(
    () => {
      const off = revealSection(root.current!);
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        // One-time sweep that teaches the slider.
        ScrollTrigger.create({
          trigger: "[data-compare]",
          start: "top 70%",
          once: true,
          onEnter: () => {
            gsap.timeline()
              .to(posObj.current, { v: 78, duration: 0.7, ease: "power2.inOut", onUpdate: () => setPosState(posObj.current.v) })
              .to(posObj.current, { v: 22, duration: 0.9, ease: "power2.inOut", onUpdate: () => setPosState(posObj.current.v) })
              .to(posObj.current, { v: 50, duration: 0.6, ease: "power2.out", onUpdate: () => setPosState(posObj.current.v) });
          },
        });
      });
      return () => {
        off();
        mm.revert();
      };
    },
    { scope: root },
  );

  const accent = story.lady ? "text-lady-500" : "text-red-500";

  const arrows = (
    <div className="flex gap-2">
      {[-1, 1].map((d) => (
        <button key={d} type="button" onClick={() => go(active + d)} aria-label={d < 0 ? "Previous" : "Next"} className={`grid h-11 w-11 place-items-center rounded-full ${d > 0 ? "bg-red-500" : "border border-white/20"}`}>
          <svg viewBox="0 0 18 12" className={`h-3 w-[18px] ${d < 0 ? "rotate-180" : ""}`} fill="none" aria-hidden="true">
            <path d="M0 6H16M11 1L16 6L11 11" stroke="currentColor" strokeWidth="1.8" />
          </svg>
        </button>
      ))}
    </div>
  );

  return (
    <section ref={root} id="results" className="screen container-x" aria-labelledby="results-title">
      <div className="screen-fill grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.2fr)_minmax(0,0.88fr)] lg:gap-5">
        {/* col 1: heading + coverflow picker */}
        <div className="flex min-h-0 flex-col">
          <SectionHeading index={6} label={dict.results.label} title={dict.results.title} accent={dict.results.accent} titleClass="!text-[clamp(26px,min(3.3vw,6vh),64px)]" accentClass="!text-[clamp(32px,min(4vw,7.2vh),78px)]" />
          <p data-reveal className="mt-[clamp(10px,2vh,24px)] max-w-[400px] text-[clamp(14px,1.8vh,16px)] leading-[1.55] text-bone-200">{dict.results.body}</p>

          <div
            className="relative mt-[clamp(14px,3vh,32px)] h-[clamp(170px,26vh,260px)] touch-pan-y select-none [perspective:1000px] lg:mt-auto"
            onPointerDown={(e) => (swipe.current = e.clientX)}
            onPointerUp={(e) => {
              if (swipe.current === null) return;
              const dx = e.clientX - swipe.current;
              if (Math.abs(dx) > 40) go(active + (dx < 0 ? 1 : -1));
              swipe.current = null;
            }}
            data-cursor={dict.results.drag}
            role="group"
            aria-roledescription="carousel"
          >
            <div className="absolute bottom-0 left-1/2 h-10 w-[80%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(ellipse,rgba(227,20,27,0.35),transparent_70%)]" aria-hidden="true" />
            {stories.map((s, i) => {
              let off = i - active;
              if (off > 2) off -= stories.length;
              if (off < -2) off += stories.length;
              const abs = Math.abs(off);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => (off === 0 ? setFlipped((f) => !f) : go(i))}
                  aria-label={t(s.who, locale)}
                  aria-current={off === 0}
                  className="absolute left-1/2 top-0 aspect-[22/29] h-[92%] overflow-hidden rounded-[18px] transition-[transform,opacity,filter] duration-700 ease-[var(--ease-out-expo)]"
                  style={{
                    transform: `translateX(calc(-50% + ${off * 62}%)) translateZ(${-abs * 110}px) rotateY(${-off * 38}deg)`,
                    opacity: abs > 2 ? 0 : 1 - abs * 0.25,
                    filter: off === 0 ? "none" : "brightness(0.5)",
                    zIndex: 10 - abs,
                    boxShadow: off === 0 ? `0 24px 50px -18px ${s.lady ? "rgba(211,19,79,.6)" : "rgba(227,20,27,.6)"}` : "none",
                    outline: off === 0 ? `2px solid ${s.lady ? "#D3134F" : "#E3141B"}` : "none",
                  }}
                >
                  <Image src={s.img} alt="" fill sizes="200px" className="object-cover object-right" />
                  <span className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-ink-950/95" />
                  <span className="absolute inset-x-3 bottom-3 text-left">
                    <span className={`font-display block text-[clamp(18px,2.6vh,24px)] ${s.lady ? "text-lady-500" : "text-red-500"}`}>{s.big} {kgUnit}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-[clamp(10px,2vh,20px)] flex items-center justify-between gap-4">
            <Button href={`/${locale}#trial`} onClick={(e) => onAnchor(e, `/${locale}#trial`)} size="sm">
              {dict.results.start}
            </Button>
            {arrows}
          </div>
        </div>

        {/* col 2: before / after */}
        <div data-compare data-reveal className="min-h-0 lg:h-full">
          <Compare img={story.img} pos={pos} setPos={setPos} labels={{ before: dict.results.before, after: dict.results.after, drag: dict.results.drag }} />
        </div>

        {/* col 3: 3D flip card */}
        <div data-reveal className="min-h-0 [perspective:1400px]">
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            aria-pressed={flipped}
            aria-label={dict.results.flip}
            className="relative block h-full min-h-[440px] w-full text-left transition-transform duration-700 ease-[var(--ease-in-out-quart)] [transform-style:preserve-3d] lg:min-h-0"
            style={{ transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
          >
            <span className="card absolute inset-0 flex flex-col gap-[clamp(10px,2vh,20px)] p-[clamp(18px,3vh,32px)] [backface-visibility:hidden]">
              <span className="label !text-[11px] text-ink-400">{t(story.who, locale)}</span>
              <span className={`font-display text-[clamp(48px,min(5vw,9vh),84px)] leading-none ${accent}`}>{story.big} {kgUnit}</span>
              <span className="text-[14px] text-bone-200">
                {story.months} {dict.results.months} · {t(story.program, locale)}
              </span>
              <span className="grid grid-cols-3 gap-2">
                {[
                  [story.stats[0], dict.results.weight],
                  [story.stats[1], dict.results.waist],
                  [story.stats[2], dict.results.bench],
                ].map(([v, l]) => (
                  <span key={l} className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
                    <span className="font-display tabular block text-[13px] xl:text-[15px]">{v}</span>
                    <span className="text-[11px] text-ink-400">{l}</span>
                  </span>
                ))}
              </span>
              <span className="font-accent mt-auto text-[clamp(22px,3.4vh,32px)] leading-[1.02]">“{t(story.quote, locale)}”</span>
              <span className="label flex items-center gap-2 !text-[10px] text-ink-400">⟲ {dict.results.flip}</span>
            </span>
            <span className={`absolute inset-0 flex flex-col justify-between rounded-[24px] p-8 text-white [backface-visibility:hidden] [transform:rotateY(180deg)] ${story.lady ? "bg-lady-500" : "bg-red-500"}`}>
              <span className="label !text-[12px] text-white/80">{dict.results.program}</span>
              <span>
                <span className="font-display block text-[clamp(28px,4.4vh,40px)] leading-none">{t(story.program, locale)}</span>
                <span className="font-accent mt-3 block text-[clamp(30px,4.8vh,44px)] text-ink-950">
                  {story.months} {dict.results.months} · {dict.results.perWeek}
                </span>
                <span className="mt-4 block text-[15px] text-white/85">{t(story.who, locale)}</span>
              </span>
              <span className="label !text-[10px] text-white/80">⟲ {dict.results.flip}</span>
            </span>
          </button>
        </div>
      </div>
      <p className="mt-3 shrink-0 text-[12px] text-ink-500">{dict.results.note}</p>
    </section>
  );
}
