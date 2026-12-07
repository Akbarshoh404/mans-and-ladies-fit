import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { clubs } from "@/lib/data";

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://mensfit.uz";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/lady-fit", ...clubs.map((c) => `/clubs/${c.slug}`)];
  return paths.flatMap((p) =>
    locales.map((l) => ({
      url: `${base}/${l}${p}`,
      changeFrequency: "weekly" as const,
      priority: p === "" ? 1 : 0.8,
      alternates: { languages: Object.fromEntries(locales.map((x) => [x, `${base}/${x}${p}`])) },
    })),
  );
}
