"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";

/** Fired when the intro is finished (or skipped). Hero entrance listens for it. */
export const READY_EVENT = "mf:ready";
export function whenReady(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  if ((window as unknown as { __mfReady?: boolean }).__mfReady) {
    cb();
    return () => {};
  }
  window.addEventListener(READY_EVENT, cb, { once: true });
  return () => window.removeEventListener(READY_EVENT, cb);
}
function markReady() {
  (window as unknown as { __mfReady?: boolean }).__mfReady = true;
  window.dispatchEvent(new Event(READY_EVENT));
}

/** First visit per session: FF mark draws itself while the counter runs to 100, then the curtain lifts. */
export function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(true);

  useEffect(() => {
    const el = root.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const seen = sessionStorage.getItem("mf-intro") === "1";
    if (!el || seen || reduced) {
      setShow(false);
      markReady();
      return;
    }
    sessionStorage.setItem("mf-intro", "1");
    document.documentElement.style.overflow = "hidden";

    const counter = el.querySelector<HTMLElement>("[data-count]")!;
    const bar = el.querySelector<HTMLElement>("[data-bar]")!;
    const paths = el.querySelectorAll<SVGPathElement>("path");
    paths.forEach((p) => {
      const len = p.getTotalLength();
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = `${len}`;
    });

    const state = { v: 0 };
    let assetsDone = false;
    const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
    Promise.race([fontsReady, new Promise((r) => setTimeout(r, 2500))]).then(() => {
      assetsDone = true;
    });

    const tl = gsap.timeline();
    tl.to(paths, { strokeDashoffset: 0, duration: 1, stagger: 0.08, ease: "power2.inOut" }, 0)
      .to(paths, { fillOpacity: 1, duration: 0.35, stagger: 0.04 }, 0.9)
      .to(state, {
        v: 100,
        duration: 1.5,
        ease: "power2.inOut",
        onUpdate: () => {
          counter.textContent = String(Math.round(state.v)).padStart(3, "0");
          bar.style.transform = `scaleX(${state.v / 100})`;
        },
      }, 0)
      .add(() => {
        if (!assetsDone) tl.pause();
        const wait = () => (assetsDone ? tl.resume() : setTimeout(wait, 60));
        wait();
      })
      .to(el.querySelector("[data-inner]"), { yPercent: -12, autoAlpha: 0, duration: 0.5, ease: "power2.in" })
      .to(el, { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "expo.inOut" }, "-=0.15")
      .add(() => {
        document.documentElement.style.overflow = "";
        markReady();
      }, "-=0.55")
      .add(() => setShow(false));

    return () => {
      tl.kill();
      document.documentElement.style.overflow = "";
    };
  }, []);

  if (!show) return null;

  return (
    <div ref={root} className="fixed inset-0 z-[100] grid place-items-center bg-ink-950" style={{ clipPath: "inset(0 0 0% 0)" }} aria-hidden="true">
      <div data-inner className="flex flex-col items-center gap-8">
        <svg viewBox="0 0 72 48" className="h-[72px] w-[108px]">
          {[
            ["M8 4H34V13H4Z", "#F5F2ED"],
            ["M14 19H34V27H10Z", "#F5F2ED"],
            ["M26 4H34V44H26Z", "#F5F2ED"],
            ["M38 4H64L68 13H38Z", "#E3141B"],
            ["M38 19H58L62 27H38Z", "#E3141B"],
            ["M38 4H46V44H38Z", "#E3141B"],
          ].map(([d, c]) => (
            <path key={d} d={d} fill={c} fillOpacity={0} stroke={c} strokeWidth={0.8} />
          ))}
        </svg>
        <div className="flex w-[180px] flex-col gap-3">
          <div className="h-px w-full bg-white/10">
            <div data-bar className="h-full w-full origin-left scale-x-0 bg-red-500" />
          </div>
          <div className="flex justify-between">
            <span className="label text-ink-400">Men’s Fit · Lady Fit</span>
            <span data-count className="label tabular text-bone-50">000</span>
          </div>
        </div>
      </div>
    </div>
  );
}
