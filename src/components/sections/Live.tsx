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

/** Hourly crowd chart: gridlines, best-time window, "now" marker and hover read-outs. */
function LiveChart({ curve, bestIdx, nowIdx, labels }: { curve: number[]; bestIdx: number; nowIdx: number; labels: { now: string; best: string } }) {
  const [hover, setHover] = useState<number | null>(null);
  const n = curve.length;
  const pct = (v: number) => Math.min(100, (v / 0.9) * 100);
  const hh = (i: number) => `${String(HOURS[i]).padStart(2, "0")}:00`;
  return (
    <div className="relative mt-3 flex h-[clamp(110px,17vh,170px)] gap-2" onPointerLeave={() => setHover(null)}>
      {/* y axis */}
      <div className="flex w-7 shrink-0 flex-col justify-between pb-5 text-right" aria-hidden="true">
        {["100%", "50%", "0"].map((l) => (
          <span key={l} className="label -translate-y-1/2 !text-[8px] !tracking-[0.06em] text-ink-500 first:translate-y-0 last:translate-y-0">{l}</span>
        ))}
      </div>
      <div className="relative min-w-0 flex-1">
        {/* plot area */}
        <div className="absolute inset-x-0 bottom-5 top-0">
          {[0, 25, 50, 75, 100].map((g) => (
            <span key={g} className={`absolute inset-x-0 h-px ${g === 0 ? "bg-white/15" : "border-t border-dashed border-white/[0.07]"}`} style={{ bottom: `${g}%` }} aria-hidden="true" />
          ))}
          {/* best window */}
          <div className="absolute inset-y-0 rounded-lg bg-quiet/[0.07] ring-1 ring-inset ring-quiet/25" style={{ left: `${(bestIdx / n) * 100}%`, width: `${(3 / n) * 100}%` }} aria-hidden="true">
            <span className="label absolute left-1/2 top-1 -translate-x-1/2 whitespace-nowrap !text-[8px] text-quiet">{labels.best}</span>
          </div>
          {/* bars */}
          <div className="absolute inset-0 flex items-end">
            {curve.map((v, i) => {
              const isNow = i === nowIdx;
              const quiet = i >= bestIdx && i < bestIdx + 3;
              const on = hover === i;
              return (
                <div key={i} className="relative flex h-full flex-1 items-end justify-center px-[2px] sm:px-[3px]" onPointerEnter={() => setHover(i)}>
                  <div
                    className={`w-full max-w-[34px] origin-bottom rounded-t-[6px] transition-[height,filter,background-color] duration-700 ease-[var(--ease-out-expo)] ${
                      isNow
                        ? "bg-gradient-to-t from-red-700 to-red-500 shadow-[0_0_24px_-2px_rgba(227,20,27,0.7)]"
                        : quiet
                          ? "bg-gradient-to-t from-quiet/40 to-quiet/90"
                          : "bg-gradient-to-t from-white/[0.05] to-white/[0.2]"
                    } ${on ? "brightness-150" : ""}`}
                    style={{ height: `${Math.max(3, pct(v))}%` }}
                    data-bar
                  />
                  {on && (
                    <span className="pointer-events-none absolute z-20 -translate-y-2 whitespace-nowrap rounded-md bg-bone-50 px-2 py-1 text-[11px] font-semibold text-ink-950 shadow-lg" style={{ bottom: `${Math.max(3, pct(v))}%` }}>
                      {hh(i)} · {Math.round(v * 100)}%
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          {/* now marker: dashed line + pill kept inside the frame */}
          {nowIdx >= 0 && (
            <div className="pointer-events-none absolute inset-y-0" style={{ left: `${((nowIdx + 0.5) / n) * 100}%` }} aria-hidden="true">
              <span className="absolute inset-y-0 w-px -translate-x-1/2 border-l border-dashed border-red-500/70" />
              <span className={`label absolute -top-1 whitespace-nowrap rounded bg-red-500 px-1.5 py-0.5 !text-[8px] text-white ${nowIdx > n - 3 ? "right-0 translate-x-2" : nowIdx < 2 ? "left-0 -translate-x-2" : "-translate-x-1/2"}`}>{labels.now}</span>
            </div>
          )}
        </div>
        {/* x labels */}
        <div className="absolute inset-x-0 bottom-0 flex h-4" aria-hidden="true">
          {curve.map((_, i) => (
            <span key={i} className={`label flex-1 text-center !text-[8px] !tracking-[0.04em] ${i === nowIdx ? "text-red-500" : "text-ink-500"}`}>{i % 3 === 0 ? String(HOURS[i]).padStart(2, "0") : ""}</span>
          ))}
        </div>
      </div>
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
        gsap.from("[data-bar]", { scaleY: 0, duration: 1, ease: "expo.out", stagger: 0.03, scrollTrigger: { trigger: "[data-chart]", start: "top 95%", once: true } });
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
    <section ref={root} id="live" className="screen container-x overflow-hidden" aria-labelledby="live-title">
      <div className="screen-fill grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-10">
        {/* left: heading + club selector */}
        <div className="flex min-h-0 flex-col">
          <SectionHeading index={4} label={dict.live.label} title={dict.live.title} accent={dict.live.accent} titleClass="!text-[clamp(28px,min(5vw,7.4vh),88px)]" accentClass="!text-[clamp(34px,min(5.8vw,8.4vh),100px)]" />
          <p data-reveal className="mt-[clamp(10px,2vh,24px)] max-w-[520px] text-[clamp(14px,1.8vh,17px)] leading-[1.55] text-bone-200">{dict.live.body}</p>
          <p data-reveal className="chip label mt-[clamp(10px,2vh,20px)] w-fit !border-red-500/50 !bg-red-500/10 !text-[11px]" aria-live="polite">
            <span className="pulse-dot h-2.5 w-2.5 rounded-full bg-red-500 text-red-500" />
            {dict.live.live} · {dict.live.updated} {ago(updatedAt, now, dict)}
          </p>
          <div className="mt-[clamp(14px,3vh,32px)] grid gap-3 sm:grid-cols-3 lg:mt-auto lg:gap-2.5">
            {clubs.map((c) => {
              const o = data?.find((x) => x.slug === c.slug);
              const active = selected === c.slug;
              return (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => setSelected(c.slug)}
                  aria-pressed={active}
                  className={`card group flex min-w-0 flex-col gap-[clamp(8px,1.4vh,12px)] p-4 text-left transition-[border-color,translate,background-color] duration-300 hover:-translate-y-0.5 lg:py-[clamp(10px,1.8vh,16px)] ${active ? (c.lady ? "!border-lady-500/70 !bg-lady-500/[0.06]" : "!border-red-500/70 !bg-red-500/[0.06]") : ""}`}
                >
                  <span className="label truncate !text-[10px] text-bone-200">{t(c.name, locale)}</span>
                  <span className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
                    <Flap value={o ? String(o.count).padStart(2, "0") : "00"} className="font-display text-[clamp(26px,3.8vh,44px)]" />
                    {o && (
                      <span className={`label flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1 !text-[9px] ${statusColor[o.status]} ${statusBg[o.status]}`}>
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {o.open ? dict.live[o.status] : dict.clubs.closedNow}
                      </span>
                    )}
                  </span>
                  <span className="flex flex-col gap-1.5">
                    <span className="h-1.5 w-full overflow-hidden rounded-full bg-ink-700">
                      <span className={`block h-full rounded-full transition-[width] duration-1000 ease-[var(--ease-out-expo)] ${c.lady ? "bg-lady-500" : "bg-red-500"}`} style={{ width: `${o ? Math.round(o.share * 100) : 0}%` }} />
                    </span>
                    <span className="text-[12px] text-ink-400 lg:[@media(max-height:1000px)]:hidden">
                      {o ? `${dict.live.training} · ${Math.round(o.share * 100)}% ${dict.live.ofCapacity} · ${dict.live.quietest} ${String(o.quietestHour).padStart(2, "0")}:00` : " "}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* right: 3D gauge + typical day */}
        <div className="flex min-h-0 flex-col gap-[clamp(10px,2vh,20px)]">
          <div className="relative mx-auto aspect-square w-full max-w-[460px] lg:aspect-auto lg:min-h-0 lg:max-w-none lg:flex-1">
            <div className="pointer-events-none absolute inset-[8%] rounded-full bg-[radial-gradient(circle,rgba(227,20,27,0.38),transparent_68%)]" aria-hidden="true" />
            <Scene3D interaction={ix} draggable cursor="SPIN" fallback="/img/gen/plate.png" fallbackAlt="Weight plate gauge" camera={{ position: [0, 0, 5.6], fov: 36 }} className="h-full w-full" sizes="(min-width:1024px) 40vw, 90vw">
              <PlateScene />
            </Scene3D>
            {sel && (
              <div className="pointer-events-none absolute bottom-[4%] right-0 rounded-2xl border border-red-500/50 bg-ink-950/80 px-4 py-3 backdrop-blur-md">
                <p className="label !text-[10px] text-ink-400">
                  {t(clubs.find((c) => c.slug === selected)!.name, locale)} · {dict.live.gauge}
                </p>
                <p className="font-display tabular text-[24px]">
                  {sel.count} / {sel.capacity}
                </p>
              </div>
            )}
          </div>

          <div data-chart className="card shrink-0 p-5 lg:px-6 lg:py-[clamp(12px,2vh,20px)]">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-start xl:flex-row xl:items-center">
              <p className="flex flex-col gap-1">
                <span className="label !text-[11px] text-bone-200">{dict.live.typical} · {t(clubs.find((c) => c.slug === selected)!.name, locale)}</span>
                <span className="label flex items-center gap-1.5 !text-[10px] text-quiet">
                  <span className="h-1.5 w-1.5 rounded-full bg-quiet" />
                  {dict.live.best}: {String(HOURS[bestIdx]).padStart(2, "0")}:00–{String(HOURS[bestIdx] + 3).padStart(2, "0")}:00
                </span>
              </p>
              <div className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto px-1" role="tablist" aria-label={dict.live.typical}>
                {dict.live.days.map((d, i) => (
                  <button
                    key={d}
                    type="button"
                    role="tab"
                    aria-selected={activeDay === i}
                    onClick={() => setDay(i)}
                    className={`label shrink-0 rounded-full px-2.5 py-1.5 !text-[10px] transition-colors ${activeDay === i ? "bg-bone-50 text-ink-950" : "bg-white/5 text-ink-400 hover:text-bone-50"}`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <LiveChart curve={curve} bestIdx={bestIdx} nowIdx={isToday ? HOURS.indexOf(hourNow) : -1} labels={{ now: dict.live.now, best: `${String(HOURS[bestIdx]).padStart(2, "0")}–${String(HOURS[bestIdx] + 3).padStart(2, "0")}` }} />
            <p className="mt-2 text-[11px] text-ink-500">{dict.live.demo}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
