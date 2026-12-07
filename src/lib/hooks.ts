"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

/* ---------- current time (null on the server and during hydration) ---------- */
const timeListeners = new Set<() => void>();
let nowValue: Date | null = null;
let timer: number | undefined;
function subscribeTime(cb: () => void) {
  timeListeners.add(cb);
  if (timer === undefined) {
    nowValue = new Date();
    timer = window.setInterval(() => {
      nowValue = new Date();
      timeListeners.forEach((l) => l());
    }, 15_000);
  }
  return () => {
    timeListeners.delete(cb);
    if (timeListeners.size === 0 && timer !== undefined) {
      window.clearInterval(timer);
      timer = undefined;
    }
  };
}
/** Current Tashkent-relevant time, ticking every 15 s. Null during SSR so time-based UI never mismatches hydration. */
export function useNow() {
  return useSyncExternalStore(
    subscribeTime,
    () => nowValue ?? (nowValue = new Date()),
    () => null,
  );
}

/** [ref, inView, seenOnce] — inView while within `margin` of the viewport. */
export function useInView<T extends Element>(margin = "200px") {
  const ref = useRef<T>(null);
  const [state, setState] = useState({ inView: false, seen: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setState((s) => ({ inView: e.isIntersecting, seen: s.seen || e.isIntersecting })), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [margin]);
  return [ref, state.inView, state.seen] as const;
}

function subscribeMq(query: string) {
  return (cb: () => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
  };
}
export function useMediaQuery(query: string, serverValue = false) {
  return useSyncExternalStore(
    subscribeMq(query),
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

export const useReducedMotion = () => useMediaQuery("(prefers-reduced-motion: reduce)");

/** WebGL availability: null on the server, boolean on the client. */
let webglCache: boolean | null = null;
export function hasWebGL() {
  if (webglCache !== null) return webglCache;
  try {
    const c = document.createElement("canvas");
    webglCache = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webglCache = false;
  }
  return webglCache;
}
const noop = () => () => {};
export const useWebGL = () => useSyncExternalStore(noop, hasWebGL, () => null);

/** Phone mask: +998 XX XXX XX XX. Returns the formatted string and whether it is complete. */
export function formatUzPhone(raw: string) {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("998")) digits = digits.slice(3);
  digits = digits.slice(0, 9);
  const parts = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)].filter(Boolean);
  return { value: "+998" + (parts.length ? " " + parts.join(" ") : ""), complete: digits.length === 9, digits };
}
