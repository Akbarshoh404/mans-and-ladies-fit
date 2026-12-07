"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "@/lib/gsap";
import { FFMark } from "@/components/ui/Logo";

/** On client-side navigation the new page enters from behind a red curtain carrying the FF mark. */
export function PageCurtain() {
  const pathname = usePathname();
  const el = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    if (first.current) {
      first.current = false;
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    node.style.backgroundColor = pathname.includes("/lady-fit") ? "#D3134F" : "#E3141B";
    const tl = gsap.timeline();
    tl.set(node, { visibility: "visible", clipPath: "inset(0 0 0 0)" })
      .fromTo(node.querySelector("svg"), { scale: 0.9, autoAlpha: 1 }, { scale: 1, autoAlpha: 0, duration: 0.5, ease: "power2.out" })
      .to(node, { clipPath: "inset(0 0 100% 0)", duration: 0.7, ease: "expo.inOut" }, 0.15)
      .set(node, { visibility: "hidden" });
    return () => {
      tl.kill();
      node.style.visibility = "hidden";
    };
  }, [pathname]);

  return (
    <div ref={el} className="pointer-events-none fixed inset-0 z-[95] grid place-items-center" style={{ visibility: "hidden" }} aria-hidden="true">
      <FFMark dark className="h-16 w-24 [&_path]:fill-ink-950" />
    </div>
  );
}
