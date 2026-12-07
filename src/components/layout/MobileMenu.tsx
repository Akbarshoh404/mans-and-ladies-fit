"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useLenis } from "@/components/providers/SmoothScroll";
import { gsap } from "@/lib/gsap";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { LanguageSwitch } from "./LanguageSwitch";
import { useAnchorNav, useNavLinks } from "./Nav";

export function MobileMenu({ open, onClose, lady }: { open: boolean; onClose: () => void; lady: boolean }) {
  const { dict, locale } = useI18n();
  const lenis = useLenis();
  const links = useNavLinks();
  const onAnchor = useAnchorNav();
  const root = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (open) {
      lenis?.stop();
      el.style.visibility = "visible";
      const tl = gsap.timeline();
      tl.fromTo(el, { clipPath: "circle(0% at calc(100% - 42px) 44px)" }, { clipPath: "circle(150% at calc(100% - 42px) 44px)", duration: reduced ? 0 : 0.75, ease: "expo.inOut" });
      tl.fromTo(el.querySelectorAll("[data-menu-item]"), { yPercent: 110 }, { yPercent: 0, duration: reduced ? 0 : 0.7, stagger: 0.05, ease: "expo.out" }, "-=0.35");
      closeBtn.current?.focus();
      const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
      window.addEventListener("keydown", onKey);
      return () => {
        window.removeEventListener("keydown", onKey);
        tl.kill();
      };
    } else {
      lenis?.start();
      const tl = gsap.to(el, {
        clipPath: "circle(0% at calc(100% - 42px) 44px)",
        duration: reduced ? 0 : 0.55,
        ease: "expo.inOut",
        onComplete: () => {
          el.style.visibility = "hidden";
        },
      });
      return () => {
        tl.kill();
      };
    }
  }, [open, lenis, onClose]);

  return (
    <div
      ref={root}
      id="mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label={dict.nav.menu}
      aria-hidden={!open}
      className={`fixed inset-0 z-[70] flex flex-col overflow-y-auto ${lady ? "bg-lady-500" : "bg-red-500"} text-white`}
      style={{ visibility: "hidden", clipPath: "circle(0% at calc(100% - 42px) 44px)" }}
    >
      <div className="container-x flex h-[76px] items-center justify-between">
        <Logo lady={lady} dark label={lady ? "LADY FIT" : "MEN’S FIT"} className="[&_path]:fill-ink-950" />
        <button ref={closeBtn} type="button" onClick={onClose} aria-label={dict.common.close} className="grid h-11 w-11 place-items-center rounded-full bg-ink-950 text-bone-50">
          <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
            <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
      </div>
      <ul className="container-x mt-6 flex flex-1 flex-col gap-1">
        {links.map((l, i) => (
          <li key={l.id} className="overflow-hidden">
            <Link href={l.href} onClick={(e) => onAnchor(e, l.href, onClose)} data-menu-item className="flex items-baseline gap-4 py-1.5">
              <span className="label text-ink-950/70 tabular">0{i + 1}</span>
              <span className="font-display text-[clamp(40px,11vw,72px)] uppercase">{l.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="container-x flex flex-col gap-5 pb-10 pt-8">
        <LanguageSwitch className="flex" onPick={onClose} />
        <Button href={`/${locale}${lady ? "/lady-fit" : ""}#trial`} onClick={(e) => onAnchor(e, `/${locale}${lady ? "/lady-fit" : ""}#trial`, onClose)} variant="light" className="w-full">
          {dict.hero.cta}
        </Button>
        <a href="tel:+998983008008" className="font-sans text-[15px]">+998 98 300 80 08</a>
      </div>
    </div>
  );
}
