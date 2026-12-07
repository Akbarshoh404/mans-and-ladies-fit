import Link from "next/link";
import type { ComponentProps } from "react";

type Variant = "primary" | "ghost" | "light" | "lady" | "dark";

type Common = {
  variant?: Variant;
  size?: "md" | "sm";
  arrow?: boolean;
  className?: string;
  children: React.ReactNode;
  cursor?: string;
};

type AsLink = Common & { href: string; external?: boolean; onClick?: React.MouseEventHandler<HTMLAnchorElement> };
type AsButton = Common & Omit<ComponentProps<"button">, "className" | "children"> & { href?: undefined };

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 18 12" className={`btn-arrow h-3 w-[18px] shrink-0 ${className}`} fill="none" aria-hidden="true">
      <path d="M0 6H16M11 1L16 6L11 11" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function Button(props: AsLink | AsButton) {
  const { variant = "primary", size = "md", arrow = true, className = "", children, cursor } = props;
  const cls = `btn btn-${variant} ${size === "sm" ? "btn-sm" : ""} ${className}`;
  const inner = (
    <>
      <span>{children}</span>
      {arrow && <Arrow />}
    </>
  );
  if ("href" in props && props.href !== undefined) {
    const { href, external, onClick } = props;
    if (external || /^(https?:|tel:|mailto:)/.test(href)) {
      return (
        <a href={href} className={cls} onClick={onClick} data-cursor={cursor} target={href.startsWith("http") ? "_blank" : undefined} rel={href.startsWith("http") ? "noopener noreferrer" : undefined}>
          {inner}
        </a>
      );
    }
    return (
      <Link href={href} className={cls} onClick={onClick} data-cursor={cursor}>
        {inner}
      </Link>
    );
  }
  const rest: Record<string, unknown> = { ...(props as AsButton) };
  for (const k of ["variant", "size", "arrow", "className", "children", "cursor", "href"]) delete rest[k];
  return (
    <button type="button" {...rest} className={cls} data-cursor={cursor}>
      {inner}
    </button>
  );
}
