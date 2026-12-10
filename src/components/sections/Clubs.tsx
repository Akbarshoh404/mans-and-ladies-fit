"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { clubs, fmtTime, openStatus, t, tashkentMinutes, yandexSearch, type Club } from "@/lib/data";
import { useNow } from "@/lib/hooks";
import { useOccupancy } from "@/lib/useOccupancy";
import { gsap, MQ, useGSAP } from "@/lib/gsap";
import { revealSection } from "@/lib/reveal";

export function OpenBadge({ club, now }: { club: Club; now: Date | null }) {
  const { dict } = useI18n();
  if (!now) return <span className="block h-[14px]" aria-hidden="true" />;
  const s = openStatus(club, tashkentMinutes(now));
  return (
    <span className="label flex items-center gap-2 !text-[11px] text-ink-400">
      <span className={`h-2 w-2 rounded-full ${s.isOpen ? "bg-quiet" : "bg-ink-500"}`} />
      {s.isOpen
        ? club.hours.close
          ? `${dict.clubs.openNow} · ${dict.clubs.until} ${fmtTime(club.hours.close)}`
          : `${dict.clubs.openNow} · ${dict.common.from} ${fmtTime(club.hours.open)}`
        : `${dict.clubs.closedNow} · ${dict.clubs.opensAt} ${fmtTime(club.hours.open)}`}
    </span>
  );
}

function ClubCard({ club, count }: { club: Club; count: number | null }) {
  const { dict, locale } = useI18n();
  const now = useNow();
  const card = useRef<HTMLElement>(null);
  const accent = club.lady ? "text-lady-500" : "text-red-500";

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !card.current) return;
    const r = card.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    gsap.to(card.current, { rotateY: x * 7, rotateX: -y * 7, duration: 0.6, ease: "power3.out", transformPerspective: 1000 });
  };
  const onLeave = () => card.current && gsap.to(card.current, { rotateY: 0, rotateX: 0, duration: 0.8, ease: "power3.out" });

  return (
    <article ref={card} onPointerMove={onMove} onPointerLeave={onLeave} className="card group relative flex min-h-0 flex-col overflow-hidden [transform-style:preserve-3d]">
      <div className="relative aspect-[424/380] overflow-hidden lg:aspect-auto lg:min-h-0 lg:flex-1">
        <div data-parallax className="absolute inset-x-0 -bottom-[8%] -top-[8%]">
          <Image
            src={club.photo}
            alt={`${t(club.name, locale)} — ${t(club.district, locale)}`}
            fill
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-[scale] duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.06]"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-ink-900" />
        <span className="chip absolute left-4 top-4 !border-0 !bg-ink-950/75 backdrop-blur-md">
          <span className={`label !text-[12px] ${accent}`}>★ {club.rating}</span>
          <span className="label !text-[10px] text-bone-200">
            {club.ratingCount} {dict.clubs.ratings}
          </span>
        </span>
        <span className={`label absolute right-4 top-4 rounded-full px-3 py-1.5 !text-[10px] text-white ${club.lady ? "bg-lady-500" : "bg-red-500"}`}>{t(club.tag, locale)}</span>
        {count !== null && (
          <span className="chip absolute bottom-4 left-4 !border-0 !bg-ink-950/80 backdrop-blur-md">
            <span className={`pulse-dot h-2 w-2 rounded-full ${club.lady ? "bg-lady-500 text-lady-500" : "bg-red-500 text-red-500"}`} />
            <span className="label !text-[10px] text-bone-50">
              {count} {dict.clubs.trainingNow}
            </span>
          </span>
        )}
      </div>
      <div className="flex flex-col gap-[clamp(6px,1.2vh,12px)] p-6 lg:shrink-0 lg:p-[clamp(16px,2.6vh,28px)]">
        <h3 className="font-display text-[clamp(22px,3.2vh,30px)]">
          <Link href={`/${locale}/clubs/${club.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {club.short}
          </Link>
        </h3>
        <p className="text-[15px] text-bone-200">{t(club.address, locale)}</p>
        <OpenBadge club={club} now={now} />
        <div className="relative z-10 mt-auto flex flex-wrap gap-x-6 gap-y-2 pt-[clamp(4px,1vh,12px)]">
          <a href={yandexSearch(club.mapQuery)} target="_blank" rel="noopener noreferrer" className={`label !text-[12px] ${accent} hover:underline`}>
            {dict.clubs.route} ↗
          </a>
          <a href={club.phoneHref} className="label !text-[12px] hover:text-red-500">
            {dict.clubs.call}
          </a>
          {club.telegram ? (
            <a href={club.telegram} target="_blank" rel="noopener noreferrer" className="label !text-[12px] hover:text-red-500">
              {dict.clubs.telegram}
            </a>
          ) : club.instagram ? (
            <a href={club.instagram} target="_blank" rel="noopener noreferrer" className="label !text-[12px] hover:text-red-500">
              Instagram
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function Clubs() {
  const { dict } = useI18n();
  const root = useRef<HTMLElement>(null);
  const { data } = useOccupancy();

  useGSAP(
    () => {
      const off = revealSection(root.current!);
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((img) => {
          gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: img, start: "top bottom", end: "bottom top", scrub: true } });
        });
      });
      return () => {
        off();
        mm.revert();
      };
    },
    { scope: root },
  );

  return (
    <section ref={root} id="clubs" className="screen container-x" aria-labelledby="clubs-title">
      <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
        <SectionHeading index={3} label={dict.clubs.label} title={dict.clubs.title} accent={dict.clubs.accent} accentClass="!text-bone-200" />
        <div className="max-w-[440px]" data-reveal>
          <p className="text-[clamp(15px,1.9vh,17px)] leading-[1.6] text-bone-200">{dict.clubs.body}</p>
          <Button href={yandexSearch("Men's Fit Ташкент")} variant="ghost" className="mt-[clamp(12px,2.4vh,24px)]">
            {dict.clubs.map}
          </Button>
        </div>
      </div>
      <div className="screen-fill mt-[clamp(20px,4vh,56px)] grid gap-6 [perspective:1200px] sm:grid-cols-2 lg:grid-cols-3" data-reveal-stagger>
        {clubs.map((c) => (
          <ClubCard key={c.slug} club={c} count={data ? (data.find((o) => o.slug === c.slug)?.count ?? null) : null} />
        ))}
      </div>
    </section>
  );
}
