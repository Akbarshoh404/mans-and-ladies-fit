"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { scrollToId, useLenis } from "@/components/providers/SmoothScroll";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { LanguageSwitch } from "./LanguageSwitch";
import { MobileMenu } from "./MobileMenu";

export function useNavLinks() {
  const { dict, locale } = useI18n();
  return [
    { id: "clubs", label: dict.nav.clubs, href: `/${locale}#clubs` },
    { id: "lady", label: dict.nav.lady, href: `/${locale}/lady-fit` },
    { id: "prices", label: dict.nav.prices, href: `/${locale}#prices` },
    { id: "booking", label: dict.nav.booking, href: `/${locale}#booking` },
    { id: "shop", label: dict.nav.shop, href: `/${locale}#shop` },
    { id: "faq", label: dict.nav.faq, href: `/${locale}#faq` },
  ];
}

/** Click handler: smooth-scroll when the target anchor is on the current page. */
export function useAnchorNav() {
  const lenis = useLenis();
  const pathname = usePathname();
  return (e: React.MouseEvent, href: string, after?: () => void) => {
    const [path, hash] = href.split("#");
    if (hash && path === pathname) {
      e.preventDefault();
      after?.();
      // Give an overlay a frame to unlock scrolling first.
      requestAnimationFrame(() => scrollToId(lenis, hash));
      history.replaceState(null, "", `#${hash}`);
    } else {
      after?.();
    }
  };
}

export function Nav() {
  const { dict, locale } = useI18n();
  const pathname = usePathname();
  const links = useNavLinks();
  const onAnchor = useAnchorNav();
  const lady = pathname.includes("/lady-fit");
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const last = useRef(0);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

  // Hysteresis: hide only after a deliberate 60px scroll down, show after 24px up.
  // Prevents the bar flickering on trackpad jitter and while pinned sections scrub.
  const anchor = useRef(0);
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      if (y < 400) {
        setHidden(false);
        anchor.current = y;
      } else {
        const goingDown = y > last.current;
        const wasDown = last.current > anchor.current;
        if (goingDown !== wasDown) anchor.current = last.current; // direction flipped
        const d = y - anchor.current;
        if (d > 60) setHidden(true);
        else if (d < -24) setHidden(false);
      }
      last.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const textCls = lady ? "text-ink-950" : "text-bone-50";

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-transform duration-500 ease-[var(--ease-out-expo)] will-change-transform ${hidden && !menuOpen ? "-translate-y-full" : "translate-y-0"}`}
      >
        {/* Always-mounted blur layer: fading opacity avoids the backdrop-filter pop-in flash. */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 -z-10 border-b backdrop-blur-xl transition-opacity duration-300 ${
            lady ? "border-black/5 bg-lady-bg/80" : "border-white/5 bg-ink-950/70"
          } ${scrolled ? "opacity-100" : "opacity-0"}`}
        />
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-red-500 focus:px-4 focus:py-2 focus:text-white">
          {dict.common.skip}
        </a>
        <nav className={`container-x flex h-[76px] items-center justify-between gap-6 lg:h-[88px] ${textCls}`} aria-label="Main">
          <Link href={lady ? `/${locale}/lady-fit` : `/${locale}`} aria-label={lady ? "Lady Fit" : "Men’s Fit"} className="shrink-0">
            <Logo lady={lady} dark={lady} />
          </Link>

          <ul
            className={`hidden items-center gap-1 rounded-full border px-2 py-1.5 xl:flex ${
              lady ? "border-black/10 bg-white/60" : "border-white/10 bg-ink-800/70"
            } backdrop-blur-md`}
          >
            {links.map((l) => {
              const active = l.id === "lady" ? lady : false;
              return (
                <li key={l.id}>
                  <Link
                    href={l.href}
                    onClick={(e) => onAnchor(e, l.href)}
                    className={`label block rounded-full px-4 py-2.5 !text-[12px] transition-colors ${
                      active ? "bg-[var(--accent)] text-white" : lady ? "text-ink-700 hover:bg-black/5 hover:text-ink-950" : "text-bone-200 hover:bg-white/5 hover:text-bone-50"
                    }`}
                  >
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-3 lg:gap-5">
            <LanguageSwitch className="hidden sm:flex" />
            <Button
              href={`/${locale}${lady ? "/lady-fit" : ""}#trial`}
              onClick={(e) => onAnchor(e, `/${locale}${lady ? "/lady-fit" : ""}#trial`)}
              variant={lady ? "lady" : "primary"}
              size="sm"
              className="hidden md:inline-flex"
            >
              {dict.nav.freeTrial}
            </Button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={dict.nav.menu}
              aria-expanded={menuOpen}
              className={`grid h-11 w-11 place-items-center rounded-full border xl:hidden ${lady ? "border-black/15 bg-white/70" : "border-white/15 bg-white/5"}`}
            >
              <span className="flex w-[18px] flex-col gap-[6px]">
                <span className={`h-[2px] w-full ${lady ? "bg-ink-950" : "bg-bone-50"}`} />
                <span className={`h-[2px] w-full ${lady ? "bg-ink-950" : "bg-bone-50"}`} />
              </span>
            </button>
          </div>
        </nav>
      </header>
      <MobileMenu open={menuOpen} onClose={closeMenu} lady={lady} />
    </>
  );
}
