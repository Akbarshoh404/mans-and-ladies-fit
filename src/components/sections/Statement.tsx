"use client";

import { useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { gsap, MQ, useGSAP } from "@/lib/gsap";

const pillCls: Record<string, string> = {
  r: "bg-red-500 text-bone-50 -rotate-2",
  g: "bg-lady-500 text-bone-50 rotate-2",
  w: "bg-bone-50 text-ink-950",
};

/** Words light up one by one (blur → sharp) while the section is pinned; pills pop in. */
export function Statement() {
  const { dict } = useI18n();
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      const build = (pin: boolean) => {
        const words = gsap.utils.toArray<HTMLElement>("[data-word]");
        const tl = gsap.timeline({
          scrollTrigger: pin
            ? { trigger: root.current, start: "top top", end: "+=130%", scrub: 0.2, pin: true }
            : { trigger: root.current, start: "top 75%", end: "bottom 55%", scrub: 0.2 },
        });
        words.forEach((w, i) => {
          const pill = w.dataset.pill === "1";
          if (pill) {
            tl.fromTo(w, { filter: "blur(8px)", opacity: 0, scale: 0.6 }, { filter: "blur(0px)", opacity: 1, scale: 1, ease: "back.out(1.7)", duration: 1 }, i * 0.55);
          } else {
            tl.fromTo(w, { color: "#2e2e34", filter: "blur(8px)" }, { color: "#F5F2ED", filter: "blur(0px)", ease: "none", duration: 1 }, i * 0.55);
          }
        });
      };
      mm.add(MQ.desktopMotion, () => build(true));
      mm.add(MQ.mobileMotion, () => build(false));
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} className="relative flex min-h-[100svh] flex-col justify-center py-24" aria-labelledby="statement-label">
      <p id="statement-label" className="label section-label container-x absolute top-24">
        <span className="mr-3 tabular">( 01 )</span>
        {dict.statement.label}
      </p>
      <p className="container-x mx-auto flex max-w-[1240px] flex-col items-center gap-[0.12em] text-center font-display text-[clamp(22px,5.6vw,86px)] leading-[1.08]">
        {dict.statement.lines.map((line, li) => (
          <span key={li} className="flex flex-wrap items-center justify-center gap-x-[0.28em] gap-y-[0.1em]">
            {line.map(([word, kind], wi) =>
              kind in pillCls ? (
                <span key={wi} data-word data-pill="1" className={`inline-block rounded-full px-[0.42em] pb-[0.08em] pt-[0.04em] ${pillCls[kind]}`}>
                  {word}
                </span>
              ) : (
                <span key={wi} data-word className={kind === "m" ? "text-bone-50/90" : "text-bone-50"}>
                  {word}
                </span>
              ),
            )}
          </span>
        ))}
      </p>
    </section>
  );
}
