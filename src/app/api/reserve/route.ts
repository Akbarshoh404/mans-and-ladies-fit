import { getClub, products } from "@/lib/data";
import { esc, notifyTelegram, rateLimited, validName, validPhone } from "@/lib/telegram";

export async function POST(req: Request) {
  if (rateLimited(req)) return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "bad_json" }, { status: 400 });
  }
  const { name, phone, club, items } = body;
  const c = typeof club === "string" ? getClub(club) : undefined;
  if (!validName(name) || !validPhone(phone) || !c || !Array.isArray(items) || items.length === 0 || items.length > 20) {
    return Response.json({ ok: false, error: "invalid" }, { status: 422 });
  }
  const lines: string[] = [];
  for (const it of items as { id?: unknown; qty?: unknown }[]) {
    const p = products.find((x) => x.id === it.id);
    const qty = Number(it.qty);
    if (!p || !Number.isInteger(qty) || qty < 1 || qty > 20) return Response.json({ ok: false, error: "invalid_item" }, { status: 422 });
    lines.push(`• ${esc(p.name.en)} × ${qty}`);
  }
  const text = ["🛒 <b>Shop reservation</b>", ...lines, `🏋️ Pick-up: ${esc(c.name.en)}`, `👤 ${esc(name)} · 📞 ${esc(phone)}`].join("\n");
  try {
    const { delivered } = await notifyTelegram(text);
    return Response.json({ ok: true, delivered });
  } catch {
    return Response.json({ ok: false, error: "delivery_failed" }, { status: 502 });
  }
}
