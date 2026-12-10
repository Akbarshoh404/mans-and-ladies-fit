"use client";

import Image from "next/image";
import { useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { yandexSearch } from "@/lib/data";
import { gsap, MQ, useGSAP } from "@/lib/gsap";
import { revealSection } from "@/lib/reveal";

function PhotoTile({ src, alt, title, sub, className }: { src: string; alt: string; title: string; sub: string; className: string }) {
  return (
    <div data-tile className={`group relative overflow-hidden rounded-[24px] ${className}`}>
      <Image src={src} alt={alt} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover transition-[scale] duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-ink-950/10 to-ink-950/90" />
      <div className="absolute inset-x-6 bottom-[clamp(16px,2.6vh,24px)]">
        <p className="font-display text-[clamp(18px,2.8vh,22px)]">{title}</p>
        <p className="mt-1 text-[14px] text-bone-200">{sub}</p>
      </div>
    </div>
  );
}

export function Amenities() {
  const { dict } = useI18n();
  const a = dict.amenities;
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const off = revealSection(root.current!);
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        gsap.from("[data-tile]", {
          clipPath: "inset(100% 0% 0% 0% round 24px)",
          duration: 1.2,
          ease: "expo.out",
          stagger: 0.08,
          scrollTrigger: { trigger: "[data-bento]", start: "top 80%", once: true },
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
    <section ref={root} id="amenities" className="screen container-x" aria-labelledby="amenities-title">
      <SectionHeading index={7} label={a.label} title={a.title} accent={a.accent} layout="row" accentClass="!text-bone-200" />
      <div data-bento className="screen-fill mt-[clamp(18px,3.6vh,48px)] grid auto-rows-[minmax(300px,auto)] gap-4 md:grid-cols-2 lg:auto-rows-auto lg:grid-cols-[1.35fr_1fr_1fr] lg:grid-rows-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <PhotoTile src="/img/gym/k6.jpg" alt="Face-ID turnstiles under the NEVER GIVE UP sign" title={a.faceId.t} sub={a.faceId.s} className="min-h-[460px] lg:row-span-2 lg:min-h-0" />
        <PhotoTile src="/img/gym/k8.jpg" alt="Locker room" title={a.lockers.t} sub={a.lockers.s} className="" />
        <div data-tile className="flex min-h-0 flex-col justify-between overflow-hidden rounded-[24px] bg-red-500 p-[clamp(18px,3vh,28px)]">
          <div>
            <p className="font-display text-[clamp(34px,min(3.9vw,7.2vh),88px)] leading-none">{a.sauna.t}</p>
            <p className="font-accent mt-2 max-w-[260px] text-[clamp(26px,min(3vw,4.8vh),44px)] text-ink-950">{a.sauna.a}</p>
          </div>
          <p className="label !text-[11px]">{a.sauna.s}</p>
        </div>
        <div data-tile className="card flex min-h-0 flex-col gap-[clamp(10px,1.8vh,18px)] overflow-hidden p-[clamp(16px,2.6vh,28px)]">
          <p className="label !text-[12px] text-ink-400">{a.little}</p>
          <ul className="chips-fit flex flex-wrap gap-1.5">
            {a.chips.map((c) => (
              <li key={c} className="chip !px-3 !py-1.5 !text-[12px]">{c}</li>
            ))}
          </ul>
          <a href={yandexSearch("Ташкент, массив Асалабад-2, 19")} target="_blank" rel="noopener noreferrer" className="group/park mt-auto flex items-center gap-4 rounded-2xl bg-white/[0.04] p-3 transition-colors hover:bg-white/[0.08]">
            <span className="font-display grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-500 text-[22px]">P</span>
            <span className="min-w-0">
              <span className="font-display block text-[15px]">{a.parking.t}</span>
              <span className="block truncate text-[12px] text-ink-400">{a.parking.s}</span>
            </span>
            <span className="ml-auto text-red-500 transition-transform group-hover/park:translate-x-1" aria-hidden="true">↗</span>
          </a>
        </div>
        <PhotoTile src="/img/gym/k7.jpg" alt="Sports nutrition shelves" title={a.nutrition.t} sub={a.nutrition.s} className="" />
      </div>
    </section>
  );
}
