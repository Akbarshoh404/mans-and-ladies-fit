"use client";

import { useId } from "react";
import { formatUzPhone } from "@/lib/hooks";

const base =
  "w-full rounded-[14px] border bg-[color-mix(in_srgb,var(--fg)_4%,transparent)] px-5 py-[clamp(10px,1.7vh,16px)] text-[16px] text-[var(--fg)] outline-none transition-colors placeholder:text-[var(--muted)] focus:border-[var(--accent)]";

export function TextField({ label, value, onChange, error, placeholder, autoComplete, name }: { label: string; value: string; onChange: (v: string) => void; error?: string; placeholder?: string; autoComplete?: string; name: string }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-[clamp(4px,0.9vh,8px)]">
      <label htmlFor={id} className="label !text-[11px] text-[var(--muted)]">
        {label}
      </label>
      <input id={id} name={name} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} className={`${base} ${error ? "border-red-500" : "border-[var(--line)]"}`} />
      {error && (
        <p id={`${id}-e`} className="text-[13px] text-red-500">
          {error}
        </p>
      )}
    </div>
  );
}

export function PhoneField({ label, value, onChange, error }: { label: string; value: string; onChange: (v: string) => void; error?: string }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-[clamp(4px,0.9vh,8px)]">
      <label htmlFor={id} className="label !text-[11px] text-[var(--muted)]">
        {label}
      </label>
      <input
        id={id}
        name="phone"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        value={value}
        placeholder="+998 __ ___ __ __"
        onFocus={() => !value && onChange("+998 ")}
        onChange={(e) => onChange(formatUzPhone(e.target.value).value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-e` : undefined}
        className={`${base} tabular ${error ? "border-red-500" : "border-[var(--line)]"}`}
      />
      {error && (
        <p id={`${id}-e`} className="text-[13px] text-red-500">
          {error}
        </p>
      )}
    </div>
  );
}

export function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-[clamp(4px,0.9vh,8px)]">
      <label htmlFor={id} className="label !text-[11px] text-[var(--muted)]">
        {label}
      </label>
      <div className="relative">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${base} appearance-none border-[var(--line)] pr-12`}>
          {options.map((o) => (
            <option key={o.value} value={o.value} className="bg-ink-900 text-bone-50">
              {o.label}
            </option>
          ))}
        </select>
        <svg viewBox="0 0 12 8" className="pointer-events-none absolute right-5 top-1/2 h-2 w-3 -translate-y-1/2" fill="none" aria-hidden="true">
          <path d="M1 1l5 5 5-5" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </div>
    </div>
  );
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: string; lady?: boolean }[]; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--fg)_6%,transparent)] p-1.5">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`label flex-1 rounded-full px-4 py-3 !text-[12px] transition-colors ${on ? (o.lady ? "bg-lady-500 text-white" : "bg-red-500 text-white") : "text-[var(--fg-soft)] hover:text-[var(--fg)]"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export async function postJSON<T = unknown>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}
