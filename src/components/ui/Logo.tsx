type Props = { lady?: boolean; dark?: boolean; className?: string; label?: string; markOnly?: boolean };

/** Mirrored "FF" mark — left F in bone (or ink on light backgrounds), right F in brand red / Lady raspberry. */
export function FFMark({ lady, dark, className }: { lady?: boolean; dark?: boolean; className?: string }) {
  const left = dark ? "#0A0A0B" : "#F5F2ED";
  const right = lady ? "#D3134F" : "#E3141B";
  return (
    <svg viewBox="0 0 72 48" className={className} aria-hidden="true">
      <path d="M8 4H34V13H4Z" fill={left} />
      <path d="M14 19H34V27H10Z" fill={left} />
      <path d="M26 4H34V44H26Z" fill={left} />
      <path d="M38 4H64L68 13H38Z" fill={right} />
      <path d="M38 19H58L62 27H38Z" fill={right} />
      <path d="M38 4H46V44H38Z" fill={right} />
    </svg>
  );
}

export function Logo({ lady, dark, className = "", label, markOnly }: Props) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <FFMark lady={lady} dark={dark} className="h-[26px] w-[39px] shrink-0" />
      {!markOnly && (
        <span className={`font-display text-[17px] leading-none ${dark ? "text-ink-950" : "text-bone-50"}`}>
          {label ?? (lady ? "LADY FIT" : "MEN’S FIT")}
        </span>
      )}
    </span>
  );
}
