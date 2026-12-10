"use client";

import Image from "next/image";
import Link from "next/link";
import { useI18n } from "@/components/providers/I18nProvider";
import { Logo } from "@/components/ui/Logo";
import { Arrow } from "@/components/ui/Button";

/** Two halves; the hovered one grows to ~62% while the other desaturates. Stacked on phones. */
export function Split() {
  const { dict, locale } = useI18n();
  const halves = [
    { lady: false, href: `/${locale}/clubs/sherozi`, img: "/img/gym/k5.jpg", title: dict.split.menTitle, accent: dict.split.menAccent, list: dict.split.menList, cta: dict.split.menCta, alt: "Men’s Fit strength zone" },
    { lady: true, href: `/${locale}/lady-fit`, img: "/img/gen/lady.png", title: dict.split.ladyTitle, accent: dict.split.ladyAccent, list: dict.split.ladyList, cta: dict.split.ladyCta, alt: "Lady Fit member training" },
  ];
  return (
    <section className="group/split flex min-h-[100svh] w-full flex-col md:h-[100svh] md:flex-row" aria-label={`${dict.common.menFit} / ${dict.common.ladyFit}`}>
      {halves.map((h) => (
        <Link
          key={h.title}
          href={h.href}
          data-cursor={h.lady ? "LADY" : "MEN’S"}
          className="group/half relative flex min-h-[50svh] flex-1 flex-col justify-end overflow-hidden p-[var(--gutter)] transition-[flex-grow,filter] duration-700 ease-[var(--ease-in-out-quart)] md:h-auto md:flex-1 md:hover:flex-[1.6] md:group-hover/split:[&:not(:hover)]:grayscale-[0.7] md:group-hover/split:[&:not(:hover)]:brightness-75"
        >
          <Image src={h.img} alt={h.alt} fill sizes="(min-width: 768px) 62vw, 100vw" className={`object-cover transition-[scale] duration-[1.4s] ease-[var(--ease-out-expo)] group-hover/half:scale-105 ${h.lady ? "object-[50%_20%]" : ""}`} />
          <div className={`absolute inset-0 ${h.lady ? "bg-gradient-to-b from-ink-950/10 via-ink-950/30 to-ink-950/95" : "bg-gradient-to-b from-ink-950/40 via-ink-950/50 to-ink-950/95"}`} />
          {!h.lady && <div className="absolute inset-0 bg-red-500/15 mix-blend-multiply" />}
          <div className="absolute left-[var(--gutter)] top-[var(--gutter)]">
            <Logo lady={h.lady} />
          </div>
          <div className="relative">
            <p className="font-display text-[clamp(52px,min(10vw,16vh),150px)] leading-[0.9]">{h.title}</p>
            <p className={`font-accent mt-1 text-[clamp(34px,4.4vw,64px)] ${h.lady ? "text-lady-500" : "text-red-500"}`}>{h.accent}</p>
            <p className="label mt-5 !text-[11px] text-bone-200">{h.list}</p>
            <span className={`btn ${h.lady ? "btn-lady" : "btn-primary"} mt-7`}>
              <span>{h.cta}</span>
              <Arrow />
            </span>
          </div>
        </Link>
      ))}
    </section>
  );
}
