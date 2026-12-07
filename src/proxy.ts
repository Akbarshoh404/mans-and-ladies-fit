import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";

function preferredLocale(request: NextRequest): Locale {
  const cookie = request.cookies.get("lang")?.value;
  if (cookie && isLocale(cookie)) return cookie;
  const header = (request.headers.get("accept-language") ?? "").toLowerCase();
  // Pick the first supported language in the header order.
  const langs = header.split(",").map((p) => p.split(";")[0].trim().slice(0, 2));
  for (const l of langs) if (isLocale(l)) return l;
  return defaultLocale;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1] ?? "";
  if (isLocale(first)) return;

  const url = request.nextUrl.clone();
  url.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip API, Next internals and any file with an extension (images, favicon, robots…).
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
