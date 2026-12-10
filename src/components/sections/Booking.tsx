"use client";

import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import QRCode from "qrcode";
import { useI18n } from "@/components/providers/I18nProvider";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Button } from "@/components/ui/Button";
import { PhoneField, SelectField, TextField, postJSON } from "@/components/ui/Field";
import { clubs, coaches, ladyClasses, t, tashkentMinutes } from "@/lib/data";
import { formatUzPhone, useNow } from "@/lib/hooks";
import { gsap, useGSAP } from "@/lib/gsap";
import { revealSection } from "@/lib/reveal";

const SLOTS = ["07:00", "08:00", "09:00", "10:00", "12:00", "13:00", "14:00", "15:00", "18:00", "19:00", "20:00", "21:00"];

/** Stable pseudo-random availability per (who, day, slot) so the grid doesn't change on re-render. */
const busy = (key: string) => {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return ((h >>> 0) % 100) < 28;
};

/** Tashkent calendar day (UTC+5) for an offset from today. */
const tashkentDay = (now: Date, offset: number) => {
  const d = new Date(now.getTime() + 5 * 3600 * 1000 + offset * 86400000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), wd: (d.getUTCDay() + 6) % 7 };
};

export function Booking() {
  const { dict, locale } = useI18n();
  const b = dict.booking;
  const root = useRef<HTMLElement>(null);
  const ticket = useRef<HTMLDivElement>(null);
  const now = useNow();

  const [kind, setKind] = useState<"personal" | "group">("personal");
  const [who, setWho] = useState(coaches[0].id);
  const [club, setClub] = useState("kadysheva");
  const [dayIdx, setDayIdx] = useState(0);
  const [slot, setSlot] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string; slot?: string }>({});
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [code, setCode] = useState("");
  const [qr, setQr] = useState("");

  const days = useMemo(() => (now ? Array.from({ length: 7 }, (_, i) => tashkentDay(now, i)) : []), [now]);
  const nowMin = now ? tashkentMinutes(now) : 0;
  const options = kind === "personal" ? coaches.map((c) => ({ id: c.id, lady: c.lady, label: b.coach, sub: dict.coaches.roles[c.role], img: c.img })) : ladyClasses.map((c) => ({ id: c.id, lady: true, label: t(c.name, locale), sub: t(c.sub, locale), img: "" }));
  const current = options.find((o) => o.id === who) ?? options[0];
  const lady = current.lady;
  const clubOptions = clubs.filter((c) => (lady ? true : !c.lady));

  // keep the club valid for the chosen coach / class (derived, not stored)
  const effectiveClub = lady && kind === "group" ? "beruniy" : !lady && club === "beruniy" ? "kadysheva" : club;

  const monthFmt = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(locale === "uz" ? "uz-Latn" : locale, { month: "long", timeZone: "UTC" });
    } catch {
      return new Intl.DateTimeFormat("en", { month: "long", timeZone: "UTC" });
    }
  }, [locale]);
  const day = days[dayIdx];

  const slotState = (s: string) => {
    if (!day) return "busy";
    const [h, m] = s.split(":").map(Number);
    if (dayIdx === 0 && h * 60 + m <= nowMin + 60) return "past";
    return busy(`${who}-${day.y}${day.m}${day.d}-${s}`) ? "busy" : "free";
  };

  useGSAP(() => revealSection(root.current!), { scope: root });

  const tilt = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !ticket.current) return;
    const r = ticket.current.getBoundingClientRect();
    gsap.to(ticket.current, { rotateY: ((e.clientX - r.left) / r.width - 0.5) * 12, rotateX: -((e.clientY - r.top) / r.height - 0.5) * 12, duration: 0.6, ease: "power3.out" });
  };

  const confirm = async () => {
    const errs = {
      name: name.trim().length < 2 ? dict.trial.invalidName : undefined,
      phone: formatUzPhone(phone).complete ? undefined : dict.trial.invalidPhone,
      slot: slot ? undefined : b.pickSlot,
    };
    setErrors(errs);
    if (errs.name || errs.phone || errs.slot || !day) return;
    setState("sending");
    try {
      const date = `${day.y}-${String(day.m + 1).padStart(2, "0")}-${String(day.d).padStart(2, "0")}`;
      const res = await postJSON<{ code: string }>("/api/booking", { kind, who: current.id, whoLabel: current.sub, club: effectiveClub, date, time: slot, name, phone, locale });
      setCode(res.code);
      setQr(await QRCode.toString(`MENSFIT|${res.code}|${date}|${slot}|${effectiveClub}`, { type: "svg", margin: 0, color: { dark: "#0A0A0B", light: "#F5F2ED" } }));
      setState("done");
    } catch {
      setState("error");
    }
  };

  const reset = () => {
    setState("idle");
    setSlot(null);
    setCode("");
  };

  const accentBg = lady ? "bg-lady-500" : "bg-red-500";
  const clubName = t(clubs.find((c) => c.slug === effectiveClub)!.name, locale);

  return (
    <section ref={root} id="booking" className="screen container-x" aria-labelledby="booking-title">
      <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
        <SectionHeading index={11} label={b.label} title={b.title} accent={b.accent} layout="row" titleClass="!text-[clamp(28px,min(5vw,7vh),84px)]" accentClass="!text-[clamp(34px,min(5.8vw,8vh),96px)]" />
        <div data-reveal role="radiogroup" aria-label={b.label} className="flex w-fit gap-1.5 rounded-full bg-white/[0.06] p-1.5">
          {(["personal", "group"] as const).map((k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={kind === k}
              onClick={() => {
                setKind(k);
                setWho(k === "personal" ? coaches[0].id : ladyClasses[0].id);
                setSlot(null);
              }}
              className={`label rounded-full px-5 py-3 !text-[12px] transition-colors ${kind === k ? "bg-red-500 text-white" : "text-bone-200"}`}
            >
              {k === "personal" ? b.personal : b.group}
            </button>
          ))}
        </div>
      </div>

      <div className="screen-fill mt-[clamp(16px,3vh,40px)] grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.25fr)_minmax(0,0.9fr)]" data-reveal-stagger>
        {/* step 1 */}
        <div className="card flex min-h-0 flex-col gap-[clamp(8px,1.6vh,16px)] p-6 lg:p-[clamp(16px,2.4vh,28px)]">
          <p className="label !text-[11px] text-ink-400">01 · {kind === "personal" ? b.step1 : b.step1Group}</p>
          <div data-lenis-prevent className="no-scrollbar flex max-h-[330px] flex-col gap-2 overflow-y-auto lg:max-h-none lg:min-h-0 lg:flex-1" role="radiogroup" aria-label={kind === "personal" ? b.step1 : b.step1Group}>
            {options.map((o) => {
              const on = o.id === current.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    setWho(o.id);
                    setSlot(null);
                  }}
                  className={`flex shrink-0 items-center gap-3.5 rounded-2xl border p-[clamp(6px,1.1vh,12px)] text-left transition-colors ${on ? (o.lady ? "border-lady-500/80 bg-lady-500/10" : "border-red-500/80 bg-red-500/10") : "border-white/10 bg-white/[0.03] hover:border-white/25"}`}
                >
                  {o.img ? (
                    <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
                      <Image src={o.img} alt="" fill sizes="48px" className="object-cover object-top" />
                    </span>
                  ) : (
                    <span className={`font-display grid h-12 w-12 shrink-0 place-items-center rounded-full text-[15px] ${on ? accentBg : "bg-ink-700"}`}>{o.label.slice(0, 1)}</span>
                  )}
                  <span className="flex flex-col">
                    <span className="label !text-[12px] text-bone-50">{kind === "personal" ? o.sub : o.label}</span>
                    <span className="text-[13px] text-ink-400">{kind === "personal" ? (o.lady ? dict.common.ladyFit : dict.common.menFit) : o.sub}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <SelectField label={b.club} value={effectiveClub} onChange={(v) => setClub(v)} options={clubOptions.map((c) => ({ value: c.slug, label: t(c.name, locale) }))} />
        </div>

        {/* step 2 */}
        <div className="card flex min-h-0 flex-col gap-[clamp(10px,2vh,20px)] overflow-hidden p-6 lg:p-[clamp(16px,2.4vh,28px)]">
          <div className="flex items-center justify-between gap-3">
            <p className="label !text-[11px] text-ink-400">02 · {b.step2}</p>
            <p className="label !text-[11px] capitalize text-bone-200">{day ? `${monthFmt.format(new Date(Date.UTC(day.y, day.m, day.d)))} ${day.y}` : " "}</p>
          </div>
          <div className="grid grid-cols-7 gap-1.5" role="radiogroup" aria-label={b.step2}>
            {(days.length ? days : Array.from({ length: 7 }, () => null)).map((d, i) => {
              const on = i === dayIdx;
              return (
                <button
                  key={i}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={!d}
                  onClick={() => {
                    setDayIdx(i);
                    setSlot(null);
                  }}
                  className={`keycap flex flex-col items-center gap-1 rounded-xl py-[clamp(6px,1.2vh,10px)] ${on ? "bg-bone-50 text-ink-950" : "bg-white/[0.06] text-bone-50"}`}
                >
                  <span className={`label !text-[9px] ${on ? "text-ink-700" : "text-ink-400"}`}>{d ? dict.live.days[d.wd] : "··"}</span>
                  <span className="font-display tabular text-[19px] leading-none">{d ? d.d : "–"}</span>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4" role="radiogroup" aria-label={b.pickSlot}>
            {SLOTS.map((s) => {
              const st = slotState(s);
              const on = slot === s;
              const disabled = st !== "free";
              return (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={disabled}
                  onClick={() => {
                    setSlot(s);
                    setErrors((e) => ({ ...e, slot: undefined }));
                  }}
                  className={`keycap tabular rounded-xl py-[clamp(8px,1.6vh,14px)] text-[15px] font-medium ${on ? `${accentBg} text-white` : disabled ? "cursor-not-allowed bg-white/[0.02] text-ink-500 line-through !shadow-none" : "bg-white/[0.06] text-bone-50 hover:bg-white/[0.1]"}`}
                >
                  {s}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-5 text-[12px] text-ink-400">
            <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-bone-50" />{b.free}</span>
            <span className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${accentBg}`} />{b.selected}</span>
            <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-ink-500" />{b.booked}</span>
          </div>
          {errors.slot && <p className="text-[13px] text-red-500" role="alert">{errors.slot}</p>}
        </div>

        {/* step 3: 3D ticket */}
        <div className="min-h-0 [perspective:1200px]" onPointerMove={tilt} onPointerLeave={() => ticket.current && gsap.to(ticket.current, { rotateX: 0, rotateY: 0, duration: 0.8 })}>
          <div ref={ticket} className="relative h-full min-h-[600px] [transform-style:preserve-3d] lg:min-h-0">
            <div className="relative h-full transition-transform duration-[900ms] ease-[var(--ease-in-out-quart)] [transform-style:preserve-3d]" style={{ transform: state === "done" ? "rotateY(180deg)" : "rotateY(0deg)" }}>
              {/* front */}
              <div className="absolute inset-0 flex flex-col gap-[clamp(6px,1.3vh,14px)] overflow-hidden rounded-[24px] bg-bone-50 p-6 text-ink-950 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] [backface-visibility:hidden] lg:p-[clamp(16px,2.4vh,28px)]" inert={state === "done"}>
                <p className="label !text-[11px] text-ink-500">03 · {b.step3}</p>
                <div>
                  <p className="font-display text-[clamp(20px,3vh,26px)] leading-none">{day ? `${dict.live.days[day.wd]} ${day.d}` : "—"}</p>
                  <p className={`font-accent mt-1 text-[clamp(28px,4.6vh,40px)] ${lady ? "text-lady-500" : "text-red-500"}`}>{slot ?? "--:--"}</p>
                </div>
                <dl className="grid grid-cols-3 gap-x-3 text-[13px] [&_dd]:truncate">
                  <div><dt className="label !text-[10px] text-ink-400">{kind === "personal" ? b.coach : b.classLabel}</dt><dd className="font-medium">{kind === "personal" ? current.sub : current.label}</dd></div>
                  <div><dt className="label !text-[10px] text-ink-400">{b.club}</dt><dd className="font-medium">{clubName}</dd></div>
                  <div><dt className="label !text-[10px] text-ink-400">{b.price}</dt><dd className="font-medium">{b.priceVal}</dd></div>
                </dl>
                <div className="relative -mx-6 my-1 shrink-0 border-t-2 border-dashed border-ink-950/20 lg:-mx-[clamp(16px,2.4vh,28px)]" aria-hidden="true">
                  <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-ink-950" />
                  <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-ink-950" />
                </div>
                <div className="theme-lady flex flex-col gap-[clamp(6px,1.2vh,12px)] [--bg:#F5F2ED]">
                  <TextField name="name" label={b.name} value={name} onChange={setName} error={errors.name} autoComplete="given-name" placeholder={dict.trial.namePh} />
                  <PhoneField label={b.phone} value={phone} onChange={setPhone} error={errors.phone} />
                </div>
                <Button onClick={confirm} disabled={state === "sending"} variant={lady ? "lady" : "primary"} className="mt-auto w-full">
                  {state === "sending" ? b.confirming : b.confirm}
                </Button>
                {state === "error" ? <p className="text-[13px] text-red-500" role="alert">{dict.trial.error}</p> : <p className="text-[12px] text-ink-500 lg:[@media(max-height:860px)]:hidden">{b.note}</p>}
              </div>
              {/* back */}
              <div className={`absolute inset-0 flex flex-col items-center justify-center gap-5 rounded-[24px] p-7 text-center text-white [backface-visibility:hidden] [transform:rotateY(180deg)] ${accentBg}`} inert={state !== "done"} aria-live="polite">
                <p className="font-display text-[30px] leading-none">{b.confirmed}</p>
                <div className="h-[184px] w-[184px] rounded-2xl bg-bone-50 p-4 [&_svg]:h-full [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
                <p className="label !text-[11px]">{b.scan}</p>
                <p className="font-display tabular text-[20px]">{b.code} #{code}</p>
                <p className="text-[14px] text-white/85">
                  {day ? `${dict.live.days[day.wd]} ${day.d}` : ""} · {slot} · {clubName}
                </p>
                <Button onClick={reset} variant="dark" size="sm">{b.again}</Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
