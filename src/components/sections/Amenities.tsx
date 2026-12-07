"use client";

import Image from "next/image";
import { useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { yandexSearch } from "@/lib/data";
import { gsap, MQ, useGSAP } from "@/lib/gsap";
import { revealSection } from "@/lib/reveal";

function PhotoTile({ src, alt, title, sub, className }: { src: string; alt: string; title: string; sub: string; className: string }) {
  return (
    <div data-tile className={`group relative overflow-hidden rounded-[24px] ${className}`}>
      <Image src={src} alt={alt} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover transition-[scale] duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-105" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-ink-950/10 to-ink-950/90" />
      <div className="absolute inset-x-6 bottom-6">
        <p className="font-display text-[22px]">{title}</p>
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
    <section ref={root} id="amenities" className="container-x scroll-mt-4 py-24 lg:py-32" aria-labelledby="amenities-title">
      <SectionHeading index={7} label={a.label} title={a.title} accent={a.accent} layout="row" accentClass="!text-bone-200" />
      <div data-bento className="mt-14 grid auto-rows-[minmax(300px,auto)] gap-4 md:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr] lg:grid-rows-[350px_354px]">
        <PhotoTile src="/img/gym/k6.jpg" alt="Face-ID turnstiles under the NEVER GIVE UP sign" title={a.faceId.t} sub={a.faceId.s} className="min-h-[460px] lg:row-span-2" />
        <PhotoTile src="/img/gym/k8.jpg" alt="Locker room" title={a.lockers.t} sub={a.lockers.s} className="" />
        <div data-tile className="flex flex-col justify-between rounded-[24px] bg-red-500 p-7">
          <div>
            <p className="font-display text-[clamp(56px,6vw,88px)] leading-none">{a.sauna.t}</p>
            <p className="font-accent mt-3 max-w-[260px] text-[clamp(34px,3vw,44px)] text-ink-950">{a.sauna.a}</p>
          </div>
          <p className="label !text-[11px]">{a.sauna.s}</p>
        </div>
        <div data-tile className="card flex flex-col gap-5 p-7">
          <p className="label !text-[12px] text-ink-400">{a.little}</p>
          <ul className="flex flex-wrap gap-2">
            {a.chips.map((c) => (
              <li key={c} className="chip">{c}</li>
            ))}
          </ul>
        </div>
        <PhotoTile src="/img/gym/k7.jpg" alt="Sports nutrition shelves" title={a.nutrition.t} sub={a.nutrition.s} className="" />
      </div>
      <div data-reveal className="card mt-4 flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <div className="flex items-center gap-5">
          <span className="font-display grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-red-500 text-[30px]">P</span>
          <div>
            <p className="font-display text-[20px]">{a.parking.t}</p>
            <p className="mt-1 text-[14px] text-ink-400">{a.parking.s}</p>
          </div>
        </div>
        <Button href={yandexSearch("Ташкент, массив Асалабад-2, 19")} variant="ghost" size="sm">
          {a.route}
        </Button>
      </div>
    </section>
  );
}
