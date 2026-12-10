"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAnchorNav } from "@/components/layout/Nav";
import { whenReady } from "@/components/layout/Preloader";
import { Button } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { fmtSoum, ladyClasses, prices, schedule, scheduleTimes, t, tashkentWeekday } from "@/lib/data";
import { useNow } from "@/lib/hooks";
import { gsap, MQ, SplitText, useGSAP } from "@/lib/gsap";
import { revealSection } from "@/lib/reveal";

export function LadyHero() {
  const { dict, locale } = useI18n();
  const l = dict.lady;
  const onAnchor = useAnchorNav();
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        const split = SplitText.create("[data-lady-title]", { type: "words,chars", mask: "chars", wordsClass: "inline-block whitespace-nowrap" });
        gsap.set(split.chars, { yPercent: 110 });
        gsap.set("[data-arch]", { clipPath: "inset(100% 0% 0% 0% round 999px 999px 28px 28px)" });
        gsap.set("[data-lady-fade]", { autoAlpha: 0, y: 24 });
        const off = whenReady(() => {
          const tl = gsap.timeline({ defaults: { ease: "expo.out" }, onComplete: () => split.revert() });
          tl.to("[data-arch]", { clipPath: "inset(0% 0% 0% 0% round 999px 999px 28px 28px)", duration: 1.4, ease: "expo.inOut" })
            .to(split.chars, { yPercent: 0, duration: 1.1, stagger: 0.03 }, 0.3)
            .to("[data-lady-fade]", { autoAlpha: 1, y: 0, duration: 1, stagger: 0.07 }, 0.6);
        });
        gsap.to("[data-float]", { y: -8, duration: 2.4, ease: "sine.inOut", yoyo: true, repeat: -1 });
        gsap.to("[data-arch-img]", { yPercent: 8, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true } });
        return () => {
          off();
          split.revert();
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className="relative overflow-hidden pb-20 pt-[120px] lg:min-h-[max(100svh,760px)] lg:pb-0" aria-labelledby="lady-title">
      <div className="pointer-events-none absolute right-[-10%] top-[5%] aspect-square w-[70vw] max-w-[900px] rounded-full bg-[radial-gradient(circle,rgba(211,19,79,0.28),rgba(211,19,79,0)_65%)]" aria-hidden="true" />
      <div className="container-x relative grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
        <div className="relative z-10">
          <p data-lady-fade className="chip label !border-black/10 !bg-white/70 !text-[11px] text-ink-700">
            <span className="h-2 w-2 rounded-full bg-lady-500" />
            {l.pill}
          </p>
          <h1 id="lady-title" className="mt-8">
            <span data-lady-title className="font-display block text-[clamp(36px,6.2vw,100px)] text-ink-950">{l.title}</span>
            <span className="font-accent block text-[clamp(48px,9vw,150px)] text-lady-500" data-lady-fade>
              {l.accent}
            </span>
          </h1>
          <p data-lady-fade className="mt-8 max-w-[520px] text-[17px] leading-[1.6] text-ink-700">{l.body}</p>
          <div data-lady-fade className="mt-8 flex flex-wrap items-center gap-5">
            <Button href={`/${locale}/lady-fit#trial`} onClick={(e) => onAnchor(e, `/${locale}/lady-fit#trial`)} variant="lady">
              {l.cta}
            </Button>
            <a href={`/${locale}/lady-fit#schedule`} onClick={(e) => onAnchor(e, `/${locale}/lady-fit#schedule`)} className="label !text-[12px] text-ink-950 underline-offset-4 hover:underline">
              {l.schedule} →
            </a>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[520px]">
          <div data-arch className="relative aspect-[520/720] overflow-hidden rounded-t-full rounded-b-[28px] bg-ink-950">
            <div data-arch-img className="absolute inset-x-0 -bottom-[8%] -top-[8%]">
              <Image src="/img/gen/lady.png" alt="Lady Fit member with a dumbbell" fill priority sizes="(min-width:1024px) 40vw, 90vw" className="object-cover object-[50%_25%]" />
            </div>
          </div>
          <div data-lady-fade className="absolute -right-2 top-[8%] grid h-[124px] w-[124px] place-items-center rounded-full bg-ink-950 text-center sm:-right-8 sm:h-[148px] sm:w-[148px]">
            <span>
              <span className="label block !text-[10px] text-lady-500">{l.women}</span>
              <span className="font-display block text-[20px] leading-tight text-bone-50 sm:text-[24px]">{l.only}</span>
            </span>
          </div>
          <div data-lady-fade className="absolute -left-4 bottom-[10%] sm:-left-12">
            <div data-float className="flex items-center gap-4 rounded-full bg-white px-5 py-3.5 shadow-[0_20px_50px_-15px_rgba(80,20,40,0.35)]">
              <span className="font-display text-[30px] text-ink-950">9.5</span>
              <span>
                <span className="block text-[12px] tracking-[0.2em] text-lady-500">★★★★★</span>
                <span className="text-[13px] text-ink-500">873 {l.ratings}</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function LadyClasses() {
  const { dict, locale } = useI18n();
  const l = dict.lady;
  const root = useRef<HTMLElement>(null);
  const now = useNow();
  const today = now ? tashkentWeekday(now) : -1;
  const [filter, setFilter] = useState<string | null>(null);
  useGSAP(() => revealSection(root.current!), { scope: root });

  return (
    <section ref={root} id="schedule" className="container-x scroll-mt-4 bg-white py-24 lg:py-32" aria-labelledby="classes-title" style={{ marginInline: 0 }}>
      <SectionHeading index={1} label={l.classesLabel} title={l.classesTitle} accent={l.classesAccent} layout="row" titleClass="text-ink-950" />
      <div className="mt-14 grid grid-cols-2 gap-3 lg:grid-cols-4" data-reveal-stagger>
        {ladyClasses.map((c, i) => {
          const on = filter === c.id;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={on}
              onClick={() => setFilter(on ? null : c.id)}
              className={`group flex h-[150px] min-w-0 flex-col justify-between rounded-[24px] p-4 text-left sm:h-[190px] sm:p-6 transition-[background-color,color,translate] duration-500 hover:-translate-y-1 ${on ? "bg-ink-950 text-bone-50" : "bg-lady-bg text-ink-950 hover:bg-lady-soft"}`}
            >
              <span className={`label !text-[11px] ${on ? "text-lady-500" : "text-ink-400"}`}>{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="font-display block text-[13px] uppercase leading-tight min-[400px]:text-[15px] sm:text-[20px]">{t(c.name, locale)}</span>
                <span className={`mt-1 block text-[13px] sm:text-[14px] ${on ? "text-bone-200" : "text-ink-500"}`}>{t(c.sub, locale)}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div data-reveal className="mt-6 overflow-x-auto rounded-[28px] bg-lady-bg p-5 lg:p-8">
        <table className="w-full min-w-[720px] border-separate border-spacing-2 text-left">
          <thead>
            <tr>
              <th className="w-20" />
              {dict.live.days.slice(0, 6).map((d, i) => (
                <th key={d} scope="col" className={`label !text-[11px] ${i === today ? "text-lady-500" : "text-ink-500"}`}>
                  {d}
                  {i === today && <span className="ml-2 rounded-full bg-lady-500 px-2 py-0.5 !text-[9px] text-white">{dict.common.today}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {scheduleTimes.map((time, ti) => (
              <tr key={time}>
                <th scope="row" className="label tabular !text-[11px] text-ink-400">{time}</th>
                {[0, 1, 2, 3, 4, 5].map((d) => {
                  const cls = schedule.find(([wd, tIdx]) => wd === d && tIdx === ti);
                  const c = cls && ladyClasses.find((x) => x.id === cls[2]);
                  const dim = filter && c && c.id !== filter;
                  return (
                    <td key={d} className="h-12">
                      {c && (
                        <span className={`label inline-block rounded-xl px-3 py-2.5 !text-[10px] transition-opacity ${d === today ? "bg-ink-950 text-white" : "bg-white text-ink-950"} ${dim ? "opacity-25" : ""}`}>
                          {t(c.name, locale)}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-[13px] text-ink-500">{l.sampleNote}</p>
    </section>
  );
}

export function LadyPrivacy() {
  const { dict } = useI18n();
  const l = dict.lady;
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const off = revealSection(root.current!);
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        gsap.from("[data-wipe]", { clipPath: "polygon(0 0, 0 0, 0 100%, 0 100%)", duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: "[data-wipe]", start: "top 75%", once: true } });
        gsap.from("[data-line]", { scaleX: 0, transformOrigin: "left", duration: 1, ease: "expo.out", stagger: 0.15, scrollTrigger: { trigger: "[data-lines]", start: "top 80%", once: true } });
      });
      return () => {
        off();
        mm.revert();
      };
    },
    { scope: root },
  );
  return (
    <section ref={root} className="container-x py-24 lg:py-32" aria-labelledby="privacy-title">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <div data-wipe className="relative aspect-[620/708] overflow-hidden rounded-[28px]" style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)" }}>
          <Image src="/img/gym/k10.jpg" alt="Lady Fit changing room with the lit LADY FIT mirror" fill sizes="(min-width:1024px) 45vw, 100vw" className="object-cover" />
        </div>
        <div>
          <SectionHeading index={2} label={l.privacyLabel} title={l.privacyTitle} accent={l.privacyAccent} titleClass="text-ink-950" />
          <ul data-lines className="mt-12 flex flex-col">
            {l.privacy.map((p) => (
              <li key={p.t} className="relative py-7">
                <span data-line className="absolute inset-x-0 top-0 h-px bg-ink-950/15" />
                <p className="font-display text-[22px] uppercase text-ink-950">{p.t}</p>
                <p className="mt-2 max-w-[520px] text-[16px] text-ink-500">{p.s}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export function LadyPrice() {
  const { dict, locale } = useI18n();
  const l = dict.lady;
  const onAnchor = useAnchorNav();
  const root = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const off = revealSection(root.current!);
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        const el = root.current!.querySelector<HTMLElement>("[data-price]")!;
        const o = { v: 0 };
        gsap.to(o, { v: prices.ladyMonthly, duration: 1.4, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 85%", once: true }, onUpdate: () => (el.textContent = fmtSoum(o.v)) });
      });
      return () => {
        off();
        mm.revert();
      };
    },
    { scope: root },
  );
  return (
    <section ref={root} className="theme-dark relative overflow-hidden bg-ink-950 py-24 text-bone-50 [--accent:var(--color-lady-500)] lg:py-28">
      <div className="pointer-events-none absolute -left-40 -top-40 h-[700px] w-[700px] rounded-full bg-[radial-gradient(circle,rgba(211,19,79,0.35),transparent_65%)]" aria-hidden="true" />
      <div className="container-x relative grid items-center gap-12 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <p className="label text-lady-500" data-reveal>{l.priceLabel}</p>
          <p className="font-display tabular mt-4 text-[clamp(64px,10vw,160px)] leading-none" data-reveal>
            <span data-price>{fmtSoum(prices.ladyMonthly)}</span>
          </p>
          <p className="mt-4 text-[17px] text-bone-200" data-reveal>{l.priceUnit}</p>
          <div className="mt-8 flex flex-wrap gap-3" data-reveal>
            <Button href={`/${locale}/lady-fit#trial`} onClick={(e) => onAnchor(e, `/${locale}/lady-fit#trial`)} variant="lady">{l.cta}</Button>
            <Button href={`/${locale}/lady-fit#prices`} onClick={(e) => onAnchor(e, `/${locale}/lady-fit#prices`)} variant="ghost">{l.allPlans}</Button>
          </div>
        </div>
        <figure data-reveal className="mx-auto w-full max-w-[420px]">
          <div className="relative aspect-[420/440] overflow-hidden rounded-[28px]">
            <Image src="/img/gen/coach-f.png" alt={dict.coaches.roles.women} fill sizes="420px" className="object-cover object-top" />
          </div>
          <figcaption className="font-accent mt-5 text-[30px] leading-[1.02]">{l.quote}</figcaption>
        </figure>
      </div>
    </section>
  );
}
