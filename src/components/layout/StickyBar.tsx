"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/providers/I18nProvider";
import { socials } from "@/lib/data";
import { useAnchorNav } from "./Nav";
import { Button } from "@/components/ui/Button";

/** Phones only: Telegram · Call · Free trial. Appears after the hero, hides when the trial form is on screen. */
export function StickyBar() {
  const { dict, locale } = useI18n();
  const pathname = usePathname();
  const lady = pathname.includes("/lady-fit");
  const onAnchor = useAnchorNav();
  const [pastHero, setPastHero] = useState(false);
  const [trialVisible, setTrialVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setPastHero(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const trial = document.getElementById("trial");
    let io: IntersectionObserver | undefined;
    if (trial) {
      io = new IntersectionObserver(([e]) => setTrialVisible(e.isIntersecting), { threshold: 0.15 });
      io.observe(trial);
    }
    return () => {
      window.removeEventListener("scroll", onScroll);
      io?.disconnect();
    };
  }, [pathname]);

  const show = pastHero && !trialVisible;
  const trialHref = `/${locale}${lady ? "/lady-fit" : ""}#trial`;

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink-900/90 px-3 pt-3 backdrop-blur-xl transition-transform duration-500 ease-[var(--ease-out-expo)] md:hidden ${show ? "translate-y-0" : "translate-y-full"}`}
      style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
      aria-hidden={!show}
    >
      <div className="flex items-center gap-2">
        <a href={socials.telegram} target="_blank" rel="noopener noreferrer" tabIndex={show ? 0 : -1} aria-label={dict.sticky.telegram} className="grid size-12 shrink-0 place-items-center rounded-full bg-white/10 text-bone-50">
          <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
            <path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.1l-4.8-1.5c-1-.3-1.1-1 .2-1.5L20.5 2.8c.9-.3 1.6.2 1.4 1.5Z" />
          </svg>
        </a>
        <a href="tel:+998983008008" tabIndex={show ? 0 : -1} aria-label={dict.sticky.call} className="grid size-12 shrink-0 place-items-center rounded-full bg-white/10 text-bone-50">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
            <path d="M5 3h3.5l1.8 4.6-2.3 1.5a11 11 0 0 0 6 6l1.5-2.3L20 14.5V18a2 2 0 0 1-2.2 2A16 16 0 0 1 3 5.2 2 2 0 0 1 5 3Z" strokeLinejoin="round" />
          </svg>
        </a>
        <Button href={trialHref} onClick={(e) => onAnchor(e, trialHref)} variant={lady ? "lady" : "primary"} size="sm" className="min-w-0 flex-1 [&>span]:truncate">
          {dict.sticky.trial}
        </Button>
      </div>
    </div>
  );
}
