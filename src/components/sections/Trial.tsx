"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { Button } from "@/components/ui/Button";
import { PhoneField, Segmented, SelectField, TextField, postJSON } from "@/components/ui/Field";
import { clubs, t, type ClubSlug } from "@/lib/data";
import { formatUzPhone } from "@/lib/hooks";
import { gsap, MQ, useGSAP } from "@/lib/gsap";
import { revealSection } from "@/lib/reveal";

type Props = { defaultClub?: ClubSlug; defaultSection?: "men" | "lady"; image?: string; lady?: boolean };

export function Trial({ defaultClub = "kadysheva", defaultSection = "men", image = "/img/gym/k1.jpg", lady = false }: Props) {
  const { dict, locale } = useI18n();
  const tr = dict.trial;
  const root = useRef<HTMLElement>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [club, setClub] = useState<string>(defaultClub);
  const [section, setSection] = useState<"men" | "lady">(defaultSection);
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const isLady = section === "lady";

  useGSAP(
    () => {
      const off = revealSection(root.current!);
      const mm = gsap.matchMedia();
      mm.add(MQ.anyMotion, () => {
        gsap.fromTo("[data-trial-bg]", { scale: 1.18 }, { scale: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "center center", scrub: true } });
      });
      return () => {
        off();
        mm.revert();
      };
    },
    { scope: root },
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = { name: name.trim().length < 2 ? tr.invalidName : undefined, phone: formatUzPhone(phone).complete ? undefined : tr.invalidPhone };
    setErrors(errs);
    if (errs.name || errs.phone) return;
    setState("sending");
    try {
      await postJSON("/api/lead", { name: name.trim(), phone, club, section, locale, page: window.location.pathname });
      setState("done");
    } catch {
      setState("error");
    }
  };

  return (
    <section ref={root} id="trial" className={`theme-dark screen isolate justify-center overflow-hidden bg-ink-950 text-bone-50 ${lady ? "[--accent:var(--color-lady-500)]" : ""}`} aria-labelledby="trial-title">
      <div data-trial-bg className="absolute inset-0 -z-10">
        <Image src={image} alt="" fill sizes="100vw" className="object-cover" />
      </div>
      <div className="absolute inset-0 -z-10 bg-ink-950/80" />
      <div className={`absolute inset-0 -z-10 bg-gradient-to-r ${lady ? "from-lady-500/40" : "from-red-500/35"} via-transparent to-transparent`} />

      <div className="container-x grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-center xl:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
        <div>
          <p className="label mb-5 text-bone-50" data-reveal>
            {tr.label}
          </p>
          <h2 id="trial-title">
            <span className="split-line"><span data-reveal-line className="font-display block text-[clamp(34px,min(6.2vw,10vh),118px)]">{tr.title}</span></span>
            <span className="split-line"><span data-reveal-line className={`font-accent block text-[clamp(38px,min(6.8vw,11.4vh),132px)] ${lady ? "text-lady-500" : "text-red-500"}`}>{tr.accent1}</span></span>
            <span className="split-line"><span data-reveal-line className="font-accent block text-[clamp(38px,min(6.8vw,11.4vh),132px)]">{tr.accent2}</span></span>
          </h2>
          <p data-reveal className="mt-8 max-w-[460px] text-[17px] leading-[1.6] text-bone-200">{tr.body}</p>
        </div>

        <div data-reveal className="rounded-[32px] border border-white/10 bg-ink-950/85 p-7 backdrop-blur-xl lg:px-10 lg:py-[clamp(20px,3.6vh,40px)]">
          {state === "done" ? (
            <div className="flex min-h-[420px] flex-col items-start justify-center gap-5" role="status">
              <span className={`grid h-16 w-16 place-items-center rounded-full text-[28px] ${lady ? "bg-lady-500" : "bg-red-500"}`}>✓</span>
              <p className="font-display text-[34px]">{tr.success}</p>
              <p className="text-[16px] text-bone-200">{tr.successBody}</p>
              <Button
                variant="ghost"
                onClick={() => {
                  setState("idle");
                  setName("");
                  setPhone("");
                }}
              >
                {tr.again}
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="flex flex-col gap-[clamp(10px,2vh,20px)]">
              <p className="font-display text-[22px]">{tr.form.toUpperCase()}</p>
              <TextField name="name" label={tr.name} value={name} onChange={setName} error={errors.name} autoComplete="given-name" placeholder={tr.namePh} />
              <PhoneField label={tr.phone} value={phone} onChange={setPhone} error={errors.phone} />
              <SelectField label={tr.club} value={club} onChange={setClub} options={clubs.map((c) => ({ value: c.slug, label: `${t(c.name, locale)} · ${t(c.district, locale)}` }))} />
              <Segmented label={tr.section} value={section} onChange={setSection} options={[{ value: "men", label: dict.common.menFit }, { value: "lady", label: dict.common.ladyFit, lady: true }]} />
              <Button type="submit" disabled={state === "sending"} variant={isLady ? "lady" : "primary"} className="mt-1 w-full">
                {state === "sending" ? tr.sending : tr.send}
              </Button>
              {state === "error" ? (
                <p className="text-[14px] text-red-500" role="alert">{tr.error}</p>
              ) : (
                <p className="flex items-center gap-2 text-[13px] text-ink-400">
                  <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#2AABEE]" fill="currentColor" aria-hidden="true"><path d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.8.8l-4.8-3.6-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 8.9-8c.4-.3-.1-.5-.6-.2l-11 6.9-4.7-1.5c-1-.3-1-1 .2-1.5L20.6 3c.9-.3 1.6.2 1.3 1.3Z" /></svg>
                  {tr.tg}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
