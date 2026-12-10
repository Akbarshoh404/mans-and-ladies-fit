"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { useLenis } from "@/components/providers/SmoothScroll";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { PhoneField, SelectField, TextField, postJSON } from "@/components/ui/Field";
import { Scene3D } from "@/components/three/Scene3D";
import { clubs, products, t } from "@/lib/data";
import { cartActions, useCart } from "@/lib/cart";
import { formatUzPhone } from "@/lib/hooks";
import { gsap, MQ, useGSAP } from "@/lib/gsap";
import { revealSection } from "@/lib/reveal";

const TubScene = dynamic(() => import("@/components/three/TubScene"), { ssr: false });

function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { dict, locale } = useI18n();
  const lenis = useLenis();
  const cart = useCart();
  const items = Object.entries(cart);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [club, setClub] = useState("kadysheva");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      lenis?.stop();
      closeRef.current?.focus();
      const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
      window.addEventListener("keydown", onKey);
      return () => {
        window.removeEventListener("keydown", onKey);
        lenis?.start();
      };
    }
  }, [open, lenis, onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = { name: name.trim().length < 2 ? dict.trial.invalidName : undefined, phone: formatUzPhone(phone).complete ? undefined : dict.trial.invalidPhone };
    setErrors(errs);
    if (errs.name || errs.phone || !items.length) return;
    setState("sending");
    try {
      await postJSON("/api/reserve", { name, phone, club, items: items.map(([id, qty]) => ({ id, qty })), locale });
      setState("done");
      cartActions.clear();
    } catch {
      setState("error");
    }
  };

  return (
    <div className={`fixed inset-0 z-[80] ${open ? "" : "pointer-events-none"}`} aria-hidden={!open} inert={!open}>
      <div onClick={onClose} className={`absolute inset-0 bg-ink-950/70 backdrop-blur-sm transition-opacity duration-500 ${open ? "opacity-100" : "opacity-0"}`} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={dict.shop.cart}
        data-lenis-prevent
        className={`absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col overflow-y-auto border-l border-white/10 bg-ink-900 p-7 transition-transform duration-700 ease-[var(--ease-out-expo)] ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        <div className="flex items-center justify-between">
          <p className="font-display text-[28px]">{dict.shop.cart}</p>
          <button ref={closeRef} type="button" onClick={onClose} aria-label={dict.common.close} className="grid h-11 w-11 place-items-center rounded-full border border-white/15">
            <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true"><path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="2" /></svg>
          </button>
        </div>
        {state === "done" ? (
          <div className="mt-10 flex flex-col gap-4">
            <p className="font-accent text-[44px] text-red-500">✓</p>
            <p className="text-[17px] text-bone-200">{dict.shop.sent}</p>
            <Button onClick={() => { setState("idle"); onClose(); }} variant="ghost">{dict.common.close}</Button>
          </div>
        ) : (
          <>
            <ul className="mt-8 flex flex-col gap-3">
              {items.length === 0 && <li className="text-[15px] text-ink-400">{dict.shop.cartEmpty}</li>}
              {items.map(([id, qty]) => {
                const p = products.find((x) => x.id === id);
                if (!p) return null;
                return (
                  <li key={id} className="flex items-center gap-4 rounded-2xl border border-white/10 p-3">
                    <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-ink-950">
                      <Image src={p.img} alt="" fill sizes="64px" className="object-cover" />
                    </span>
                    <span className="flex-1">
                      <span className="font-display block text-[15px]">{t(p.name, locale)}</span>
                      <span className="text-[12px] text-ink-400">{t(p.desc, locale)}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <button type="button" aria-label="−" onClick={() => cartActions.setQty(id, qty - 1)} className="grid h-8 w-8 place-items-center rounded-full bg-white/10">−</button>
                      <span className="tabular w-5 text-center">{qty}</span>
                      <button type="button" aria-label="+" onClick={() => cartActions.setQty(id, qty + 1)} className="grid h-8 w-8 place-items-center rounded-full bg-white/10">+</button>
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-4 text-[13px] text-ink-400">{dict.shop.cartNote}</p>
            <form onSubmit={submit} className="mt-6 flex flex-col gap-4" noValidate>
              <TextField name="name" label={dict.shop.name} value={name} onChange={setName} error={errors.name} autoComplete="given-name" placeholder={dict.trial.namePh} />
              <PhoneField label={dict.shop.phone} value={phone} onChange={setPhone} error={errors.phone} />
              <SelectField label={dict.shop.club} value={club} onChange={setClub} options={clubs.filter((c) => !c.lady).map((c) => ({ value: c.slug, label: t(c.name, locale) }))} />
              <Button type="submit" disabled={state === "sending" || items.length === 0} className="mt-2 w-full">
                {state === "sending" ? dict.trial.sending : dict.shop.send}
              </Button>
              {state === "error" && <p className="text-[14px] text-red-500" role="alert">{dict.trial.error}</p>}
            </form>
          </>
        )}
      </aside>
    </div>
  );
}

export function Shop() {
  const { dict, locale } = useI18n();
  const root = useRef<HTMLElement>(null);
  const cart = useCart();
  const count = Object.values(cart).reduce((a, b) => a + b, 0);
  const [filter, setFilter] = useState(0);
  const [flavour, setFlavour] = useState(0);
  const [open, setOpen] = useState(false);
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const closeDrawer = useCallback(() => setOpen(false), []);
  const shown = products.filter((p) => filter === 0 || p.cat === filter);

  const add = (id: string) => {
    cartActions.add(id);
    setJustAdded(id);
    window.setTimeout(() => setJustAdded((v) => (v === id ? null : v)), 1400);
  };

  useGSAP(() => revealSection(root.current!), { scope: root });
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        gsap.fromTo("[data-product]", { y: 30, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, stagger: 0.06, ease: "expo.out" });
      });
      return () => mm.revert();
    },
    { scope: root, dependencies: [filter] },
  );

  const onTilt = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    gsap.to(e.currentTarget, { rotateY: ((e.clientX - r.left) / r.width - 0.5) * 10, rotateX: -((e.clientY - r.top) / r.height - 0.5) * 10, transformPerspective: 900, duration: 0.5, ease: "power3.out" });
  };
  const offTilt = (e: React.PointerEvent<HTMLElement>) => gsap.to(e.currentTarget, { rotateX: 0, rotateY: 0, duration: 0.7, ease: "power3.out" });

  return (
    <section ref={root} id="shop" className="screen container-x" aria-labelledby="shop-title">
      <div className="screen-fill grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-8">
        {/* featured 3D turntable */}
        <div data-reveal className="card relative flex min-h-0 flex-col overflow-hidden lg:order-none">
          <div className="absolute -left-20 -top-20 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(227,20,27,0.3),transparent_65%)]" aria-hidden="true" />
          <div className="relative aspect-square w-full lg:aspect-auto lg:min-h-0 lg:flex-1">
            <Scene3D draggable cursor="360°" fallback="/img/gen/whey.png" fallbackAlt="Whey protein tub on a podium" camera={{ position: [0, 0.55, 8.6], fov: 32 }} className="h-full w-full" sizes="(min-width:1024px) 45vw, 100vw">
              <TubScene />
            </Scene3D>
            <span className="label pointer-events-none absolute left-5 top-5 w-fit rounded-full bg-red-500 px-3 py-1.5 !text-[10px] text-white">{dict.shop.featured}</span>
            <span className="chip label pointer-events-none absolute right-5 top-5 !text-[10px] text-bone-50 backdrop-blur-md">⟲ {dict.shop.rotate}</span>
          </div>
          <div className="relative flex shrink-0 flex-col gap-[clamp(8px,1.6vh,16px)] border-t border-white/[0.06] p-[clamp(16px,2.8vh,32px)]">
            <h3 className="flex flex-wrap items-baseline gap-x-3">
              <span className="font-display text-[clamp(20px,3.2vh,34px)]">{t(products[0].name, locale).toUpperCase()}</span>
              <span className="font-accent text-[clamp(24px,3.6vh,38px)] text-red-500">{dict.shop.approved}</span>
            </h3>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Flavour">
                {dict.shop.flavours.map((f, i) => (
                  <button key={f} type="button" role="radio" aria-checked={flavour === i} onClick={() => setFlavour(i)} className={`label rounded-full px-3.5 py-2 !text-[10px] transition-colors ${flavour === i ? "bg-bone-50 text-ink-950" : "border border-white/15 text-bone-200 hover:text-bone-50"}`}>
                    {f}
                  </button>
                ))}
              </div>
              <Button size="sm" onClick={() => add("whey")}>{justAdded === "whey" ? `✓ ${dict.shop.added}` : dict.shop.reserve}</Button>
            </div>
          </div>
        </div>

        {/* heading, filters, grid */}
        <div className="flex min-h-0 flex-col">
          <SectionHeading index={8} label={dict.shop.label} title={dict.shop.title} accent={dict.shop.accent} layout="row" titleClass="!text-[clamp(28px,min(4.6vw,7.4vh),80px)]" accentClass="!text-[clamp(34px,min(5.2vw,8.4vh),92px)]" />
          <p data-reveal className="mt-[clamp(8px,1.6vh,18px)] max-w-[480px] text-[clamp(14px,1.8vh,16px)] leading-[1.55] text-bone-200">{dict.shop.body}</p>
          <div className="no-scrollbar -mx-1 mt-[clamp(12px,2.4vh,24px)] flex shrink-0 gap-1.5 overflow-x-auto px-1" role="tablist" aria-label={dict.shop.label}>
            {dict.shop.filters.map((f, i) => (
              <button key={f} type="button" role="tab" aria-selected={filter === i} onClick={() => setFilter(i)} className={`label shrink-0 rounded-full px-4 py-2.5 !text-[10px] transition-colors ${filter === i ? "bg-bone-50 text-ink-950" : "border border-white/15 text-bone-200 hover:text-bone-50"}`}>
                {f}
              </button>
            ))}
          </div>
          <div className="mt-[clamp(10px,2vh,20px)] grid grid-cols-1 gap-3 [perspective:1200px] sm:grid-cols-2 lg:min-h-0 lg:flex-1 lg:auto-rows-[minmax(0,1fr)]">
            {shown.map((p) => (
              <article key={p.id} data-product onPointerMove={onTilt} onPointerLeave={offTilt} className="card group flex min-h-0 flex-col overflow-hidden [transform-style:preserve-3d]">
                <div className="relative aspect-square overflow-hidden bg-ink-950 lg:aspect-auto lg:min-h-0 lg:flex-1">
                  <Image src={p.img} alt={t(p.name, locale)} fill sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" className="object-cover transition-[scale,rotate] duration-700 ease-[var(--ease-out-expo)] group-hover:rotate-2 group-hover:scale-105" />
                  {p.tag && <span className={`label absolute left-3 top-3 rounded-full px-2.5 py-1 !text-[9px] ${p.cat === 4 ? "bg-bone-50 text-ink-950" : "bg-red-500 text-white"}`}>{t(p.tag, locale)}</span>}
                </div>
                <div className="flex shrink-0 items-center justify-between gap-3 px-4 py-[clamp(8px,1.4vh,14px)]">
                  <div className="min-w-0">
                    <h3 className="font-display truncate text-[14px]">{t(p.name, locale).toUpperCase()}</h3>
                    <p className="truncate text-[12px] text-ink-400">{t(p.desc, locale)}</p>
                  </div>
                  <button type="button" onClick={() => add(p.id)} aria-label={`${dict.shop.reserve}: ${t(p.name, locale)}`} className={`keycap grid h-10 w-10 shrink-0 place-items-center rounded-full text-[20px] leading-none text-white ${justAdded === p.id ? "bg-quiet" : "bg-red-500"}`}>
                    {justAdded === p.id ? "✓" : "+"}
                  </button>
                </div>
              </article>
            ))}
          </div>
          <p data-reveal className="mt-[clamp(8px,1.6vh,14px)] shrink-0 text-[12px] text-ink-400">◆ {dict.shop.strip.join("  ◆ ")}</p>
        </div>
      </div>

      {/* floating reservation button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={dict.shop.open}
        className={`fixed bottom-24 right-5 z-40 flex items-center gap-3 rounded-full bg-bone-50 py-3 pl-4 pr-5 text-ink-950 shadow-[0_20px_50px_-10px_rgba(0,0,0,0.6)] transition-[translate,opacity] duration-500 ease-[var(--ease-out-expo)] md:bottom-8 md:right-8 ${count > 0 ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"}`}
      >
        <span className="font-display grid h-8 w-8 place-items-center rounded-full bg-red-500 text-[14px] text-white">{count}</span>
        <span className="label !text-[12px]">{dict.shop.cart}</span>
      </button>
      <CartDrawer open={open} onClose={closeDrawer} />
    </section>
  );
}
