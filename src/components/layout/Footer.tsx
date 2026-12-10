"use client";

import Link from "next/link";
import { useRef } from "react";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/providers/I18nProvider";
import { clubs, socials, t } from "@/lib/data";
import { gsap, MQ, useGSAP } from "@/lib/gsap";
import { Logo } from "@/components/ui/Logo";
import { LanguageSwitch } from "./LanguageSwitch";

export function Footer() {
  const { dict, locale } = useI18n();
  const pathname = usePathname();
  const lady = pathname.includes("/lady-fit");
  const root = useRef<HTMLElement>(null);
  const word = lady ? "LADY FIT" : "MEN’S FIT";

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        gsap.from("[data-letter]", {
          yPercent: 100,
          duration: 1.1,
          ease: "expo.out",
          stagger: 0.04,
          scrollTrigger: { trigger: "[data-wordmark]", start: "top 95%", once: true },
        });
      });
    },
    { scope: root, dependencies: [lady] },
  );

  return (
    <footer ref={root} className="relative overflow-hidden bg-ink-950 pt-24 text-bone-50 lg:pt-28">
      <div className="container-x grid gap-14 lg:grid-cols-[1.1fr_2fr]">
        <div>
          <Logo lady={lady} />
          <p className="font-display mt-8 text-[44px] leading-none">GO HARD</p>
          <p className={`font-accent text-[46px] ${lady ? "text-lady-500" : "text-red-500"}`}>or go home.</p>
        </div>
        <div className="grid gap-10 sm:grid-cols-3">
          <div>
            <p className={`label mb-5 ${lady ? "text-lady-500" : "text-red-500"}`}>{dict.footer.clubs}</p>
            <ul className="space-y-4">
              {clubs.map((c) => (
                <li key={c.slug}>
                  <Link href={`/${locale}/clubs/${c.slug}`} className="block text-[15px] text-bone-50 hover:text-red-500">
                    {t(c.name, locale)}
                  </Link>
                  <a href={c.phoneHref} className="tabular text-[14px] text-bone-200 hover:text-bone-50">
                    {c.phone}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className={`label mb-5 ${lady ? "text-lady-500" : "text-red-500"}`}>{dict.footer.hours}</p>
            <ul className="space-y-3 text-[15px] text-bone-200">
              <li>{dict.footer.menHours}</li>
              <li>{dict.footer.kadHours}</li>
              <li>{dict.footer.ladyHours}</li>
            </ul>
          </div>
          <div>
            <p className={`label mb-5 ${lady ? "text-lady-500" : "text-red-500"}`}>{dict.footer.follow}</p>
            <ul className="space-y-3 text-[15px] text-bone-200">
              <li><a className="hover:text-bone-50" href={socials.instagramMain} target="_blank" rel="noopener noreferrer">Instagram · @mensfit.nurafshon</a></li>
              <li><a className="hover:text-bone-50" href={socials.instagramKad} target="_blank" rel="noopener noreferrer">Instagram · @mensfit.kadisheva</a></li>
              <li><a className="hover:text-bone-50" href={socials.telegram} target="_blank" rel="noopener noreferrer">Telegram · @mensfit_kadisheva</a></li>
            </ul>
          </div>
        </div>
      </div>

      <div data-wordmark className="container-x mt-16 select-none overflow-hidden" aria-hidden="true">
        <p className="font-display flex justify-between whitespace-nowrap text-[clamp(44px,13.2vw,210px)] leading-[0.95] text-transparent [-webkit-text-stroke:1.5px_rgba(245,242,237,0.16)]">
          {word.split("").map((ch, i) => (
            <span key={i} className="inline-block [clip-path:inset(-0.12em_-0.35em_0_-0.35em)]">
              <span data-letter className={`inline-block transition-[color,-webkit-text-stroke-color] duration-300 ${lady ? "hover:text-lady-500" : "hover:text-red-500"} hover:[-webkit-text-stroke-color:transparent]`}>
                {ch === " " ? " " : ch}
              </span>
            </span>
          ))}
        </p>
      </div>

      <div className="container-x mt-6 flex flex-col items-start justify-between gap-4 border-t border-white/10 py-7 pb-28 text-[13px] text-ink-400 sm:flex-row sm:items-center md:pb-7">
        <span>© {new Date().getFullYear()} {dict.footer.rights}</span>
        <LanguageSwitch className="flex" />
      </div>
    </footer>
  );
}
