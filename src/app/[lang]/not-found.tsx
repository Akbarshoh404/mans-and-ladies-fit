"use client";

import { useI18n } from "@/components/providers/I18nProvider";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  const { dict, locale } = useI18n();
  return (
    <section className="container-x flex min-h-[80svh] flex-col items-start justify-center gap-6 pt-28">
      <p className="label section-label">404</p>
      <h1>
        <span className="font-display block text-[clamp(56px,10vw,150px)]">{dict.notFound.title}</span>
        <span className="font-accent block text-[clamp(60px,10vw,150px)] text-red-500">{dict.notFound.accent}</span>
      </h1>
      <Button href={`/${locale}`}>{dict.notFound.cta}</Button>
    </section>
  );
}
