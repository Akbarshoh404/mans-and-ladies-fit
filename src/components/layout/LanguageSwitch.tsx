"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/providers/I18nProvider";
import { localeLabels, locales } from "@/i18n/config";

export function LanguageSwitch({ className = "", onPick }: { className?: string; onPick?: () => void }) {
  const { locale, dict } = useI18n();
  const pathname = usePathname();
  const rest = pathname.split("/").slice(2).join("/");
  return (
    <div className={`items-center gap-1 ${className}`} role="group" aria-label={dict.nav.language}>
      {locales.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest ? `/${rest}` : ""}`}
          hrefLang={l}
          aria-current={l === locale ? "true" : undefined}
          onClick={() => {
            document.cookie = `lang=${l};path=/;max-age=31536000;samesite=lax`;
            onPick?.();
          }}
          className={`label rounded-full px-2.5 py-2 !text-[12px] transition-opacity ${l === locale ? "opacity-100" : "opacity-45 hover:opacity-80"}`}
        >
          {localeLabels[l]}
        </Link>
      ))}
    </div>
  );
}
