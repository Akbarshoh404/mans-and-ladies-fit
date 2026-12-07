import "server-only";

/**
 * Sends a message to the club's Telegram chat when TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID are set.
 * Without them (demo / preview) the message is only logged and `delivered: false` is returned.
 */
export async function notifyTelegram(text: string): Promise<{ delivered: boolean }> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) {
    console.info("[telegram:demo]", text.replace(/\n/g, " | "));
    return { delivered: false };
  }
  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ chat_id: chat, text, parse_mode: "HTML", disable_web_page_preview: true }),
  });
  if (!res.ok) throw new Error(`Telegram ${res.status}`);
  return { delivered: true };
}

export const esc = (s: unknown) => String(s ?? "").replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]!);

const PHONE = /^\+998 \d{2} \d{3} \d{2} \d{2}$/;
export const validPhone = (p: unknown): p is string => typeof p === "string" && PHONE.test(p);
export const validName = (n: unknown): n is string => typeof n === "string" && n.trim().length >= 2 && n.trim().length <= 60;

/** Tiny per-IP limiter (per server instance) to stop accidental floods. */
const hits = new Map<string, number[]>();
export function rateLimited(req: Request, max = 8, windowMs = 60_000) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  return list.length > max;
}
