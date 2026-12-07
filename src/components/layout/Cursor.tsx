"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

/** Red dot follower for mouse users. Grows into a labelled disc over [data-cursor] elements. */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = dot.current;
    if (!fine || reduced || !el) return;
    el.style.display = "grid";
    const x = gsap.quickTo(el, "x", { duration: 0.35, ease: "power3" });
    const y = gsap.quickTo(el, "y", { duration: 0.35, ease: "power3" });
    let current: string | null = null;

    const move = (e: PointerEvent) => {
      x(e.clientX);
      y(e.clientY);
      const target = (e.target as Element | null)?.closest?.("[data-cursor], a, button, [role=button], input, textarea, select, label");
      const text = target?.getAttribute("data-cursor") ?? null;
      const interactive = !!target;
      const isField = !!target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
      const key = text ?? (isField ? "field" : interactive ? "link" : "none");
      if (key === current) return;
      current = key;
      if (label.current) label.current.textContent = text ?? "";
      gsap.to(el, {
        width: text ? 84 : interactive && !isField ? 44 : 12,
        height: text ? 84 : interactive && !isField ? 44 : 12,
        opacity: isField ? 0 : 1,
        backgroundColor: text ? "rgba(227,20,27,0.95)" : interactive ? "rgba(227,20,27,0.18)" : "rgba(227,20,27,1)",
        duration: 0.35,
        ease: "expo.out",
      });
    };
    const leave = () => gsap.to(el, { opacity: 0, duration: 0.2 });
    const enter = () => gsap.to(el, { opacity: 1, duration: 0.2 });
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    document.documentElement.addEventListener("pointerenter", enter);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.documentElement.removeEventListener("pointerenter", enter);
    };
  }, []);

  return (
    <div
      ref={dot}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[90] hidden -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full mix-blend-normal"
      style={{ width: 12, height: 12, backgroundColor: "rgb(227,20,27)" }}
    >
      <span ref={label} className="label !text-[10px] text-white" />
    </div>
  );
}
