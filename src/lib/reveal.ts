"use client";

import { gsap, MQ, ScrollTrigger } from "./gsap";

/**
 * Standard entrance for a section:
 *  - [data-reveal-line]  headline lines slide up from behind a mask
 *  - [data-reveal]       fade + rise
 *  - [data-reveal-stagger] > *  children rise one after another
 * Call inside useGSAP with the section as scope.
 */
export function revealSection(scope: Element) {
  const mm = gsap.matchMedia();
  mm.add(MQ.anyMotion, () => {
    const lines = scope.querySelectorAll("[data-reveal-line]");
    if (lines.length) {
      gsap.from(lines, {
        yPercent: 110,
        duration: 1.1,
        ease: "expo.out",
        stagger: 0.08,
        scrollTrigger: { trigger: lines[0], start: "top 88%", once: true },
      });
    }
    scope.querySelectorAll("[data-reveal]").forEach((el) => {
      gsap.from(el, {
        y: 36,
        autoAlpha: 0,
        duration: 1,
        ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 90%", once: true },
      });
    });
    scope.querySelectorAll("[data-reveal-stagger]").forEach((group) => {
      gsap.from(group.children, {
        y: 60,
        autoAlpha: 0,
        duration: 1.1,
        ease: "expo.out",
        stagger: 0.1,
        scrollTrigger: { trigger: group, start: "top 85%", once: true },
      });
    });
  });
  return () => mm.revert();
}

export const refreshSoon = () => window.setTimeout(() => ScrollTrigger.refresh(), 50);
