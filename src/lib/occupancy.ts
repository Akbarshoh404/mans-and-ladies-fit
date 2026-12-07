import { clubs, tashkentMinutes, tashkentWeekday, type ClubSlug } from "./data";

/** Typical share of capacity per hour 06..23 (index 0 = 06:00). Peaks after work. */
const curve = [0.15, 0.28, 0.43, 0.33, 0.25, 0.22, 0.18, 0.17, 0.15, 0.2, 0.3, 0.48, 0.68, 0.8, 0.73, 0.58, 0.4, 0.25];
const dayFactor = [1, 0.97, 1.02, 0.98, 0.92, 0.85, 0.7]; // Mon..Sun
const clubFactor: Record<ClubSlug, number> = { kadysheva: 0.95, sherozi: 1.05, beruniy: 0.7 };

export const HOURS = Array.from({ length: curve.length }, (_, i) => 6 + i);

export const typicalDay = (slug: ClubSlug, weekday: number) =>
  curve.map((v) => Math.min(0.97, v * dayFactor[weekday] * clubFactor[slug]));

/** Deterministic small noise so numbers change minute to minute without a database. */
const noise = (seed: number) => {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x) - 0.5;
};

export type Occupancy = {
  slug: ClubSlug;
  count: number;
  capacity: number;
  share: number;
  status: "quiet" | "moderate" | "busy";
  open: boolean;
  quietestHour: number;
  day: number[];
  bestFrom: number;
  bestTo: number;
};

export const occupancyFor = (slug: ClubSlug, date = new Date()): Occupancy => {
  const club = clubs.find((c) => c.slug === slug)!;
  const minutes = tashkentMinutes(date);
  const weekday = tashkentWeekday(date);
  const day = typicalDay(slug, weekday);
  const hourIdx = Math.floor(minutes / 60) - 6;
  const close = club.hours.close ?? 23 * 60;
  const open = minutes >= club.hours.open && minutes < close;
  let share = 0;
  if (open && hourIdx >= 0 && hourIdx < day.length) {
    const next = day[Math.min(hourIdx + 1, day.length - 1)];
    const f = (minutes % 60) / 60;
    share = day[hourIdx] * (1 - f) + next * f;
    share = Math.max(0.03, share + noise(Math.floor(date.getTime() / 60000) + slug.length) * 0.06);
  }
  const count = Math.round(share * club.capacity);
  const status = share < 0.35 ? "quiet" : share < 0.65 ? "moderate" : "busy";
  // quietest daytime hour between 10:00 and 17:00
  let q = 4;
  for (let i = 4; i <= 11; i++) if (day[i] < day[q]) q = i;
  // best 3-hour window during the day
  let best = 4;
  for (let i = 4; i <= 10; i++) if (day[i] + day[i + 1] + day[i + 2] < day[best] + day[best + 1] + day[best + 2]) best = i;
  return { slug, count, capacity: club.capacity, share, status, open, quietestHour: 6 + q, day, bestFrom: 6 + best, bestTo: 9 + best };
};

export const allOccupancy = (date = new Date()) => clubs.map((c) => occupancyFor(c.slug, date));
