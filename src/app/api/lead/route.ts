import { getClub } from "@/lib/data";
import { esc, notifyTelegram, rateLimited, validName, validPhone } from "@/lib/telegram";

export async function POST(req: Request) {
  if (rateLimited(req)) return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "bad_json" }, { status: 400 });
  }
  const { name, phone, club, section, locale, page } = body;
  if (!validName(name) || !validPhone(phone)) return Response.json({ ok: false, error: "invalid" }, { status: 422 });
  const c = typeof club === "string" ? getClub(club) : undefined;
  if (!c) return Response.json({ ok: false, error: "invalid_club" }, { status: 422 });

  const text = [
    "🔥 <b>Free trial request</b>",
    `👤 ${esc(name)}`,
    `📞 ${esc(phone)}`,
    `🏋️ ${esc(c.name.en)} · ${section === "lady" ? "Lady Fit" : "Men’s Fit"}`,
    `🌐 ${esc(locale)} · ${esc(page)}`,
  ].join("\n");
  try {
    const { delivered } = await notifyTelegram(text);
    return Response.json({ ok: true, delivered });
  } catch {
    return Response.json({ ok: false, error: "delivery_failed" }, { status: 502 });
  }
}
