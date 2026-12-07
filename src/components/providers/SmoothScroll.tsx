"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { whenReady } from "@/components/layout/Preloader";

const LenisContext = createContext<Lenis | null>(null);
export const useLenis = () => useContext(LenisContext);

/** Scroll to an element id (works with and without Lenis). */
export function scrollToId(lenis: Lenis | null, id: string, immediate = false) {
  const el = document.getElementById(id);
  if (!el) return false;
  if (lenis) lenis.scrollTo(el, immediate ? { immediate: true, force: true } : { duration: 1.3 }); // Lenis honours the target's scroll-margin-top
  else el.scrollIntoView({ behavior: immediate ? "auto" : "smooth", block: "start" });
  return true;
}

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const instance = new Lenis({ lerp: 0.1, wheelMultiplier: 1, touchMultiplier: 1.2, syncTouch: false, autoRaf: false });
    (window as unknown as { __lenis?: Lenis }).__lenis = instance;
    instance.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    // Lenis is an external system created after mount; exposing it through state is the intended sync.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLenis(instance);
    return () => {
      gsap.ticker.remove(tick);
      instance.destroy();
      setLenis(null);
    };
  }, []);

  // Client-side navigation: jump to top (or the hash target) and recompute every trigger.
  const lenisRef = useRef<Lenis | null>(null);
  useEffect(() => {
    lenisRef.current = lenis;
  }, [lenis]);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const l = lenisRef.current;
    const hash = window.location.hash.slice(1);
    if (!(hash && scrollToId(l, hash))) {
      if (l) l.scrollTo(0, { immediate: true });
      else window.scrollTo(0, 0);
    }
    const id = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    return () => window.clearTimeout(id);
  }, [pathname]);

  // First load with a #hash: wait until pins exist and layout has settled, then land exactly.
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (!hash) return;
    let t: number | undefined;
    let until = 0;
    // Late refreshes (fonts, images, pin spacers) can move the target after we land: re-anchor for a moment.
    const reanchor = () => {
      if (performance.now() < until) scrollToId(lenisRef.current, hash, true);
    };
    ScrollTrigger.addEventListener("refresh", reanchor);
    const off = whenReady(() => {
      t = window.setTimeout(() => {
        until = performance.now() + 3000;
        ScrollTrigger.refresh();
        reanchor();
      }, 350);
    });
    return () => {
      off();
      window.clearTimeout(t);
      ScrollTrigger.removeEventListener("refresh", reanchor);
    };
  }, []);

  // Re-measure once fonts and images have settled, and whenever the page height changes
  // (data arriving, images decoding, accordions) — stale trigger positions make pins jump.
  useEffect(() => {
    let t: number | undefined;
    let lastH = document.documentElement.scrollHeight;
    const refresh = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    };
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);
    const ro = new ResizeObserver(() => {
      const h = document.documentElement.scrollHeight;
      if (Math.abs(h - lastH) > 2) {
        lastH = h;
        refresh();
      }
    });
    const main = document.getElementById("main");
    if (main) ro.observe(main);
    return () => {
      window.removeEventListener("load", refresh);
      ro.disconnect();
      window.clearTimeout(t);
    };
  }, []);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}
