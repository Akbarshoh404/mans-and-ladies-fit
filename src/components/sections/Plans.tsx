"use client";

import { useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAnchorNav } from "@/components/layout/Nav";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { fmtSoum, prices } from "@/lib/data";
import { gsap, MQ, useGSAP } from "@/lib/gsap";
import { revealSection } from "@/lib/reveal";

type Plan = { key: string; name: string; price: number | null; priceText?: string; unit: string; badge?: string; feats: string[]; cta: string; hot?: boolean };

export function Plans({ defaultSection = "men", index = 9 }: { defaultSection?: "men" | "lady"; index?: number }) {
  const { dict, locale } = useI18n();
  const p = dict.plans;
  const onAnchor = useAnchorNav();
  const root = useRef<HTMLElement>(null);
  const [section, setSection] = useState<"men" | "lady">(defaultSection);
  const lady = section === "lady";

  const plans: Plan[] = [
    { key: "trial", name: p.trial, price: 0, unit: p.trialUnit, badge: p.offer, feats: p.trialFeat, cta: p.cta.trial },
    { key: "monthly", name: p.monthly, price: lady ? prices.ladyMonthly : prices.menMonthly, unit: p.perMonth, feats: lady ? p.ladyMonthlyFeat : p.monthlyFeat, cta: p.cta.monthly },
    lady
      ? { key: "annual", name: p.annual, price: null, priceText: p.onRequest, unit: p.askClub, feats: p.annualFeat, cta: p.cta.annual, hot: true }
      : { key: "annual", name: p.annual, price: prices.menAnnual, unit: p.perYear, badge: p.save, feats: p.annualFeat, cta: p.cta.annual, hot: true },
  ];

  useGSAP(() => revealSection(root.current!), { scope: root });
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        gsap.utils.toArray<HTMLElement>("[data-count-to]").forEach((el) => {
          const to = Number(el.dataset.countTo);
          const o = { v: 0 };
          gsap.to(o, {
            v: to,
            duration: 1.2,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 90%", once: true },
            onUpdate: () => (el.textContent = fmtSoum(o.v)),
          });
        });
        gsap.from("[data-plan]", { rotateX: 18, y: 50, autoAlpha: 0, transformPerspective: 1000, duration: 1.1, stagger: 0.1, ease: "expo.out", scrollTrigger: { trigger: "[data-plans]", start: "top 85%", once: true } });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [section] },
  );

  const trialHref = `/${locale}${lady && defaultSection === "lady" ? "/lady-fit" : ""}#trial`;

  return (
    <section ref={root} id="prices" className="screen container-x" aria-labelledby="prices-title">
      <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
        <SectionHeading index={index} label={p.label} title={p.title} accent={p.accent} layout="row" />
        <div data-reveal role="radiogroup" aria-label={p.label} className="flex w-fit gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--fg)_8%,transparent)] p-1.5">
          {(["men", "lady"] as const).map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={section === s}
              onClick={() => setSection(s)}
              className={`label whitespace-nowrap rounded-full px-5 py-3 !text-[12px] transition-colors ${section === s ? (s === "lady" ? "bg-lady-500 text-white" : "bg-red-500 text-white") : "text-[var(--fg-soft)]"}`}
            >
              {s === "men" ? dict.common.menFit : dict.common.ladyFit}
            </button>
          ))}
        </div>
      </div>

      <div data-plans className="screen-fill mt-[clamp(18px,3.6vh,48px)] grid gap-5 [perspective:1200px] lg:grid-cols-3">
        {plans.map((pl) => {
          const hot = pl.hot;
          const hotBg = lady ? "bg-lady-500 shadow-[0_40px_90px_-30px_rgba(211,19,79,0.7)]" : "bg-red-500 shadow-[0_40px_90px_-30px_rgba(227,20,27,0.7)]";
          return (
            <article key={pl.key + section} data-plan className={`flex min-h-0 flex-col gap-[clamp(10px,2vh,20px)] overflow-hidden rounded-[28px] p-8 lg:px-[clamp(24px,2.6vw,36px)] lg:py-[clamp(18px,3.4vh,36px)] ${hot ? `${hotBg} text-white` : "card"}`}>
              <div className="flex items-center justify-between gap-3">
                <span className={`label !text-[12px] ${hot ? "text-white/85" : "text-[var(--muted)]"}`}>{pl.name}</span>
                {pl.badge && <span className={`label rounded-full px-3 py-1.5 !text-[10px] ${hot ? "bg-ink-950 text-white" : "bg-[color-mix(in_srgb,var(--fg)_8%,transparent)]"}`}>{pl.badge}</span>}
              </div>
              <p className={`font-display tabular whitespace-nowrap leading-none ${pl.price !== null && pl.price >= 1_000_000 ? "text-[clamp(34px,3.3vw,50px)]" : "text-[clamp(40px,4.4vw,64px)]"}`}>
                {pl.price === null ? <span className="text-[0.62em]">{pl.priceText}</span> : <span data-count-to={pl.price}>{fmtSoum(pl.price)}</span>}
              </p>
              <p className={`text-[15px] ${hot ? "text-white/85" : "text-[var(--muted)]"}`}>{pl.unit}</p>
              <hr className={`border-0 border-t ${hot ? "border-white/25" : "border-[var(--line)]"}`} />
              <ul className="flex flex-col gap-[clamp(6px,1.4vh,14px)]">
                {pl.feats.map((f) => (
                  <li key={f} className="flex items-center gap-3 text-[clamp(13px,1.8vh,15px)]">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${hot ? "bg-white" : lady ? "bg-lady-500" : "bg-red-500"}`} />
                    {f}
                  </li>
                ))}
              </ul>
              <Button href={trialHref} onClick={(e) => onAnchor(e, trialHref)} variant={hot ? "light" : "ghost"} className="mt-auto w-full">
                {pl.cta}
              </Button>
            </article>
          );
        })}
      </div>
      <p data-reveal className="mt-[clamp(8px,1.8vh,20px)] shrink-0 text-[12px] text-[var(--muted)]">{p.note}</p>
    </section>
  );
}
