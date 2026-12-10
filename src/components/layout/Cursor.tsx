"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";

const INTERACTIVE = "[data-cursor], a, button, [role=button], [role=radio], [role=tab], [role=slider], select, label, summary";
const FIELD = /^(INPUT|TEXTAREA)$/;

/**
 * Custom cursor for mouse users (the native arrow is hidden via html.has-cursor):
 *  - a red dot that sits exactly on the pointer
 *  - a ring that trails behind, stretches with speed, and morphs over targets:
 *      links/buttons → larger red-tinted ring; [data-cursor="LABEL"] → solid disc with the label
 *  - buttons (.btn, [data-magnetic]) lean towards the pointer
 *  - press → ring squeezes; text fields → cursor steps aside for the native caret
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const d = dot.current;
    const r = ring.current;
    if (!fine || !d || !r) return;

    document.documentElement.classList.add("has-cursor");
    d.style.display = r.style.display = "block";

    const pos = { x: innerWidth / 2, y: innerHeight / 2 };
    const ringPos = { x: pos.x, y: pos.y };
    const st = { size: 38, visible: 0, dotScale: 1, dotAlpha: 1 };
    let mode = "none";
    let pressed = false;
    let magnet: HTMLElement | null = null;
    let magnetRect: DOMRect | null = null;

    const setMode = (next: string, text: string | null) => {
      if (next === mode && (next !== "label" || label.current?.textContent === text)) return;
      mode = next;
      if (label.current) label.current.textContent = next === "label" ? (text ?? "") : "";
      const size = next === "label" ? 92 : next === "link" ? 58 : next === "field" ? 10 : 38;
      gsap.to(st, { size, duration: reduced ? 0 : 0.45, ease: "expo.out" });
      r.dataset.mode = next;
      gsap.to(st, { dotScale: next === "none" ? 1 : next === "field" ? 0 : 0.5, dotAlpha: next === "label" || next === "field" ? 0 : 1, duration: 0.3, ease: "expo.out" });
    };

    const releaseMagnet = () => {
      if (!magnet) return;
      gsap.to(magnet, { "--mx": "0px", "--my": "0px", duration: 0.6, ease: "elastic.out(1, 0.45)" });
      magnet = null;
      magnetRect = null;
    };

    const evaluate = (el: Element | null) => {
      const target = el?.closest?.(INTERACTIVE) as HTMLElement | null;
      const text = target?.getAttribute("data-cursor") ?? null;
      const field = !!el && FIELD.test(el.tagName) && !["checkbox", "radio", "range"].includes((el as HTMLInputElement).type);
      setMode(field ? "field" : text ? "label" : target ? "link" : "none", text);

      // magnetic buttons
      const mag = (el?.closest?.(".btn, [data-magnetic]") as HTMLElement | null) ?? null;
      if (mag !== magnet) {
        releaseMagnet();
        if (mag && !reduced) {
          magnet = mag;
          magnetRect = mag.getBoundingClientRect();
        }
      }
      if (magnet && magnetRect) {
        const cx = magnetRect.left + magnetRect.width / 2;
        const cy = magnetRect.top + magnetRect.height / 2;
        gsap.to(magnet, { "--mx": `${(pos.x - cx) * 0.22}px`, "--my": `${(pos.y - cy) * 0.32}px`, duration: 0.4, ease: "power3.out" });
      }
    };

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pos.x = e.clientX;
      pos.y = e.clientY;
      if (st.visible === 0) {
        ringPos.x = pos.x;
        ringPos.y = pos.y;
        gsap.to(st, { visible: 1, duration: 0.3 });
      }
      evaluate(e.target as Element | null);
    };

    // content moves under a still pointer while scrolling: re-check what is under it
    let scrollRaf = 0;
    const onScroll = () => {
      releaseMagnet();
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(() => {
        scrollRaf = 0;
        evaluate(document.elementFromPoint(pos.x, pos.y));
      });
    };

    const tick = (_t: number, dtMs: number) => {
      const dt = Math.min(dtMs, 50) / 1000;
      const k = reduced ? 1 : 1 - Math.exp(-dt * 16);
      const px = ringPos.x;
      const py = ringPos.y;
      ringPos.x += (pos.x - ringPos.x) * k;
      ringPos.y += (pos.y - ringPos.y) * k;
      const vx = (ringPos.x - px) / Math.max(dt, 0.001);
      const vy = (ringPos.y - py) / Math.max(dt, 0.001);
      const speed = Math.hypot(vx, vy);
      const stretch = mode === "label" || reduced ? 0 : Math.min(speed / 4000, 0.35);
      const angle = Math.atan2(vy, vx) * (180 / Math.PI);
      const press = pressed ? 0.82 : 1;
      d.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) translate(-50%, -50%) scale(${st.dotScale})`;
      d.style.opacity = String(st.visible * st.dotAlpha);
      r.style.width = r.style.height = `${st.size}px`;
      r.style.opacity = String(st.visible);
      r.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0) translate(-50%, -50%) rotate(${angle}deg) scale(${(1 + stretch) * press}, ${(1 - stretch * 0.6) * press})`;
      if (label.current) label.current.style.transform = `rotate(${-angle}deg)`;
    };

    const down = () => (pressed = true);
    const up = () => (pressed = false);
    const leave = () => gsap.to(st, { visible: 0, duration: 0.2 });
    const enter = () => gsap.to(st, { visible: 1, duration: 0.2 });

    gsap.ticker.add(tick);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    document.documentElement.addEventListener("pointerenter", enter);
    return () => {
      gsap.ticker.remove(tick);
      releaseMagnet();
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(scrollRaf);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.documentElement.removeEventListener("pointerenter", enter);
    };
  }, []);

  return (
    <>
      <div
        ref={ring}
        aria-hidden="true"
        data-mode="none"
        className="cursor-ring pointer-events-none fixed left-0 top-0 z-[95] hidden rounded-full opacity-0"
        style={{ width: 38, height: 38 }}
      >
        <span ref={label} className="label absolute inset-0 grid place-items-center !text-[11px] !tracking-[0.14em] text-white" />
      </div>
      <div ref={dot} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[96] hidden h-[7px] w-[7px] rounded-full bg-red-500" />
    </>
  );
}
