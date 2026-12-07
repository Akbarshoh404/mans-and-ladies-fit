# Men’s Fit & Lady Fit — website

Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · GSAP + ScrollTrigger + SplitText · Lenis · three.js / React Three Fiber.

## Run

```bash
npm install
npm run dev      # http://localhost:3000  (redirects to /en, /ru or /uz by browser language)
npm run build && npm start
```

Copy `.env.example` to `.env.local` and fill the Telegram values to receive real requests.

## Pages

| Route | What |
|---|---|
| `/[lang]` | Home: hero with 3D dumbbell, statement, “Load the bar” 3D scene, clubs, live crowd meter (3D plate gauge), Men’s/Lady split, bench-press scrub, results (before/after + 3D flip + coverflow), amenities, shop (3D turntable + reservation drawer), plans, coaches, booking (3D ticket + QR), reviews, FAQ (3D kettlebell), free-trial form |
| `/[lang]/lady-fit` | Lady Fit light theme: hero, classes + weekly schedule, privacy, price, plans, trial |
| `/[lang]/clubs/[slug]` | `kadysheva`, `sherozi`, `beruniy`: hours (today highlighted), Yandex map, contacts, amenities, gallery + lightbox, trial |

Languages: `en`, `ru`, `uz` — strings in `src/i18n/*.ts` (type-checked against English), data in `src/lib/data.ts`.

## API

| Endpoint | Purpose |
|---|---|
| `POST /api/lead` | Free-trial request → Telegram |
| `POST /api/booking` | Coach / class booking → Telegram, returns booking code (shown as QR) |
| `POST /api/reserve` | Shop reservation → Telegram |
| `GET /api/occupancy` | Live crowd numbers. **Currently a time-of-day model**; replace `src/lib/occupancy.ts` with the Face-ID turnstile feed at launch |

Without `TELEGRAM_*` env vars the API runs in demo mode (`delivered: false`).

## 3D

All models are procedural (no downloaded assets): `src/components/three/*`. Canvases mount only near the viewport, pause off-screen, and fall back to still renders (`public/img/gen`) for reduced motion or no WebGL.

## Before going live — content from the club

- Real prices per club/plan (now: public 2GIS figures, Lady Fit annual “on request”)
- Coach names/photos (now: AI placeholders, roles only)
- Sherozi & Beruniy photos (gallery currently reuses Kadysheva photos)
- Real Lady Fit timetable (now: sample)
- Member transformation photos with consent (now: illustrative)
- Product list and prices for the shop
- Face-ID turnstile data access for the live meter
- Native-speaker review of the Uzbek copy
- Telegram bot token + chat id; domain (`mensfit.uz` / `ladyfit.uz`)

## Deploy

Cloudflare Workers via [OpenNext](https://opennext.js.org/cloudflare) (`wrangler.jsonc`, `open-next.config.ts`).

- `npm run preview`: build and run on the local Workers runtime
- `npm run deploy`: build and deploy from your machine (needs `npx wrangler login`)
- Git auto-deploy: Cloudflare dashboard → Workers & Pages → Create → Import a repository. Build command `npx opennextjs-cloudflare build`, deploy command `npx opennextjs-cloudflare deploy`.

Env vars: `NEXT_PUBLIC_SITE_URL` must be set as a **build** variable (it's baked in at build time). Set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` as runtime **secrets** (Worker → Settings → Variables and Secrets).
