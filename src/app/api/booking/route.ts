import { getClub } from "@/lib/data";
import { esc, notifyTelegram, rateLimited, validName, validPhone } from "@/lib/telegram";

const TIME = /^\d{2}:\d{2}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function POST(req: Request) {
  if (rateLimited(req)) return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "bad_json" }, { status: 400 });
  }
  const { kind, whoLabel, club, date, time, name, phone } = body;
  const c = typeof club === "string" ? getClub(club) : undefined;
  if (!validName(name) || !validPhone(phone) || !c || typeof date !== "string" || !DATE.test(date) || typeof time !== "string" || !TIME.test(time)) {
    return Response.json({ ok: false, error: "invalid" }, { status: 422 });
  }
  const code = `MF-${Math.floor(1000 + Math.random() * 9000)}`;
  const text = [
    `📅 <b>New booking ${code}</b>`,
    `${kind === "group" ? "Class" : "Coach"}: ${esc(whoLabel)}`,
    `🏋️ ${esc(c.name.en)}`,
    `🕒 ${esc(date)} · ${esc(time)}`,
    `👤 ${esc(name)} · 📞 ${esc(phone)}`,
  ].join("\n");
  try {
    const { delivered } = await notifyTelegram(text);
    return Response.json({ ok: true, code, delivered });
  } catch {
    return Response.json({ ok: false, error: "delivery_failed" }, { status: 502 });
  }
}
