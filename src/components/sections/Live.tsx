"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Scene3D, newInteraction, type Interaction } from "@/components/three/Scene3D";
import { clubs, t, tashkentMinutes, tashkentWeekday, type ClubSlug } from "@/lib/data";
import { HOURS, typicalDay, type Occupancy } from "@/lib/occupancy";
import { useNow } from "@/lib/hooks";
import { useOccupancy } from "@/lib/useOccupancy";
import { gsap, MQ, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { revealSection } from "@/lib/reveal";

const PlateScene = dynamic(() => import("@/components/three/PlateScene"), { ssr: false });

/** Split-flap digits: each changed digit flips in (rotateX) like an airport board. */
export function Flap({ value, className = "" }: { value: string; className?: string }) {
  return (
    <span className={`inline-flex gap-1.5 ${className}`} aria-label={value}>
      {value.split("").map((d, i) => (
        <span key={`${i}-${d}`} aria-hidden="true" className="flap-tile relative grid h-[1.45em] w-[1.05em] place-items-center overflow-hidden rounded-[0.14em] bg-gradient-to-b from-[#2a2a30] via-[#1e1e22] to-[#141417] shadow-[0_6px_14px_rgba(0,0,0,0.55)] ring-1 ring-white/[0.07]">
          <span className="flap-in leading-none">{d}</span>
          <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-ink-950" />
        </span>
      ))}
    </span>
  );
}

const statusColor = { quiet: "text-quiet", moderate: "text-amber", busy: "text-red-500" } as const;
const statusBg = { quiet: "bg-quiet/15", moderate: "bg-amber/15", busy: "bg-red-500/15" } as const;

function Bar3D({ h, tone, label, now }: { h: number; tone: "ink" | "red" | "green"; label?: string; now?: string }) {
  const c = { ink: ["#2e2e34", "#1c1c20", "#45454d"], red: ["#e3141b", "#9e0d12", "#ff5a5f"], green: ["#1f8f4e", "#13603a", "#3fd07f"] }[tone];
  const w = 30, dx = 10, dy = 6;
  const H = Math.max(6, h);
  return (
    <div className="relative flex flex-1 flex-col items-center justify-end">
      {now && <span className="label absolute -top-7 z-10 rounded bg-red-500 px-1.5 py-0.5 !text-[9px] text-white" style={{ bottom: H + dy + 8, top: "auto" }}>{now}</span>}
      <svg data-bar width="100%" viewBox={`0 0 ${w + dx} ${H + dy}`} preserveAspectRatio="xMidYMax meet" style={{ height: H + dy, maxWidth: 48 }} className="origin-bottom" aria-hidden="true">
        <path d={`M0 ${dy}H${w}V${H + dy}H0Z`} fill={c[0]} />
        <path d={`M${w} ${dy}L${w + dx} 0V${H}L${w} ${H + dy}Z`} fill={c[1]} />
        <path d={`M0 ${dy}L${dx} 0H${w + dx}L${w} ${dy}Z`} fill={c[2]} />
      </svg>
      <span className="label mt-2 h-3 !text-[9px] text-ink-400">{label}</span>
    </div>
  );
}

function ago(updatedAt: number | null, now: Date | null, dict: ReturnType<typeof useI18n>["dict"]) {
  if (!updatedAt || !now) return dict.live.justNow;
  const m = Math.floor((now.getTime() - updatedAt) / 60000);
  return m < 1 ? dict.live.justNow : `${m} ${dict.live.minAgo}`;
}

export function Live() {
  const { dict, locale } = useI18n();
  const root = useRef<HTMLElement>(null);
  const ix = useRef<Interaction>(newInteraction());
  const { data, updatedAt } = useOccupancy();
  const now = useNow();
  const [selected, setSelected] = useState<ClubSlug>("kadysheva");
  const [day, setDay] = useState<number | null>(null);
  const today = now ? tashkentWeekday(now) : 0;
  const activeDay = day ?? today;

  const sel: Occupancy | undefined = data?.find((o) => o.slug === selected);
  useEffect(() => {
    ix.current.setValue(sel ? sel.share : 0);
  }, [sel]);

  const curve = useMemo(() => typicalDay(selected, activeDay), [selected, activeDay]);
  const hourNow = now ? Math.floor(tashkentMinutes(now) / 60) : -1;
  const isToday = activeDay === today && now !== null;
  const bestIdx = useMemo(() => {
    let best = 4;
    for (let i = 4; i <= 10; i++) if (curve[i] + curve[i + 1] + curve[i + 2] < curve[best] + curve[best + 1] + curve[best + 2]) best = i;
    return best;
  }, [curve]);

  useGSAP(
    () => {
      const off = revealSection(root.current!);
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        gsap.from("[data-bar]", { scaleY: 0, duration: 1, ease: "expo.out", stagger: 0.03, scrollTrigger: { trigger: "[data-chart]", start: "top 85%", once: true } });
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
    <section ref={root} id="live" className="relative scroll-mt-4 overflow-hidden py-24 lg:py-32" aria-labelledby="live-title">
      <div className="container-x grid items-center gap-10 lg:grid-cols-[1fr_1fr]">
        <div>
          <SectionHeading index={4} label={dict.live.label} title={dict.live.title} accent={dict.live.accent} />
          <p data-reveal className="mt-8 max-w-[520px] text-[17px] leading-[1.6] text-bone-200">{dict.live.body}</p>
          <p data-reveal className="chip label mt-6 !border-red-500/50 !bg-red-500/10 !text-[11px]" aria-live="polite">
            <span className="pulse-dot h-2.5 w-2.5 rounded-full bg-red-500 text-red-500" />
            {dict.live.live} · {dict.live.updated} {ago(updatedAt, now, dict)}
          </p>
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-[560px]">
          <div className="pointer-events-none absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(227,20,27,0.38),transparent_68%)]" aria-hidden="true" />
          <Scene3D interaction={ix} fallback="/img/gen/plate.png" fallbackAlt="Weight plate gauge" camera={{ position: [0, 0, 5.6], fov: 36 }} className="h-full w-full" sizes="(min-width:1024px) 40vw, 90vw">
            <PlateScene />
          </Scene3D>
          {sel && (
            <div className="absolute bottom-[8%] right-0 rounded-2xl border border-red-500/50 bg-ink-950/80 px-4 py-3 backdrop-blur-md">
              <p className="label !text-[10px] text-ink-400">
                {t(clubs.find((c) => c.slug === selected)!.name, locale)} · {dict.live.gauge}
              </p>
              <p className="font-display tabular text-[26px]">
                {sel.count} / {sel.capacity}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="container-x mt-14 grid gap-5 md:grid-cols-3" data-reveal-stagger>
        {clubs.map((c) => {
          const o = data?.find((x) => x.slug === c.slug);
          const active = selected === c.slug;
          return (
            <button
              key={c.slug}
              type="button"
              onClick={() => setSelected(c.slug)}
              aria-pressed={active}
              className={`card flex flex-col gap-4 p-6 text-left transition-[border-color,transform] duration-300 hover:-translate-y-1 lg:p-7 ${active ? (c.lady ? "!border-lady-500/70" : "!border-red-500/70") : ""}`}
            >
              <span className="flex items-center justify-between gap-3">
                <span className="label !text-[12px] text-bone-200">{t(c.name, locale)}</span>
                {o && (
                  <span className={`label flex items-center gap-1.5 rounded-full px-2.5 py-1 !text-[10px] ${statusColor[o.status]} ${statusBg[o.status]}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {o.open ? dict.live[o.status] : dict.clubs.closedNow}
                  </span>
                )}
              </span>
              <span className="flex items-end gap-3">
                <Flap value={o ? String(o.count) : "00"} className="font-display text-[clamp(52px,6vw,76px)]" />
                <span className="pb-2 text-[14px] leading-tight text-ink-400">{dict.live.training}</span>
              </span>
              <span className="h-2 w-full overflow-hidden rounded-full bg-ink-700">
                <span className={`block h-full rounded-full transition-[width] duration-1000 ease-[var(--ease-out-expo)] ${c.lady ? "bg-lady-500" : "bg-red-500"}`} style={{ width: `${o ? Math.round(o.share * 100) : 0}%` }} />
              </span>
              <span className="text-[13px] text-ink-400">
                {o ? `${Math.round(o.share * 100)}% ${dict.live.ofCapacity} · ${dict.live.quietest} ${String(o.quietestHour).padStart(2, "0")}:00` : " "}
              </span>
            </button>
          );
        })}
      </div>

      <div data-chart className="container-x mt-6">
        <div className="card p-6 lg:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <p className="label !text-[12px] text-bone-200">
              {dict.live.typical} · {t(clubs.find((c) => c.slug === selected)!.name, locale)}
            </p>
            <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1" role="tablist" aria-label={dict.live.typical}>
              {dict.live.days.map((d, i) => (
                <button
                  key={d}
                  type="button"
                  role="tab"
                  aria-selected={activeDay === i}
                  onClick={() => setDay(i)}
                  className={`label shrink-0 rounded-full px-3 py-2 !text-[10px] transition-colors ${activeDay === i ? "bg-bone-50 text-ink-950" : "bg-white/5 text-ink-400 hover:text-bone-50"}`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <p className="chip label mt-6 !border-quiet/30 !bg-quiet/10 !text-[10px] text-quiet">
            {dict.live.best}: {String(HOURS[bestIdx]).padStart(2, "0")}:00 – {String(HOURS[bestIdx] + 3).padStart(2, "0")}:00
          </p>
          <div className="mt-8 flex h-[190px] items-end gap-1 sm:gap-2" aria-hidden="true">
            {curve.map((v, i) => {
              const hour = HOURS[i];
              const isNow = isToday && hour === hourNow;
              const quiet = i >= bestIdx && i < bestIdx + 3;
              return <Bar3D key={i} h={Math.round(v * 150)} tone={isNow ? "red" : quiet ? "green" : "ink"} label={i % 2 === 0 ? String(hour).padStart(2, "0") : ""} now={isNow ? dict.live.now : undefined} />;
            })}
          </div>
        </div>
        <p className="mt-4 text-[13px] text-ink-500">{dict.live.demo}</p>
      </div>
    </section>
  );
}
