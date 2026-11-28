# frontend/ — presentation layer

Next.js app (TypeScript, Tailwind). Bulgarian UI, mobile-first.
Talks only to the backend API.

## Run locally

```bash
cd frontend
npm install
cp .env.example .env.local   # mocks on by default
npm run dev                  # http://localhost:3000
```

To use the real backend, set `NEXT_PUBLIC_USE_MOCKS=false` in `.env.local`, start
FastAPI on `BACKEND_URL` (default `http://localhost:8000`) and restart `npm run dev`.

## How it talks to the backend

- All calls go through `src/lib/api/client.ts` (`api.getCities()`, `api.getProducts(city)`,
  `api.postBasket(...)`, `api.postReceipt(photo)`, `api.getAudit()`).
- The browser calls same-origin `/api/*`; `next.config.ts` rewrites that to `BACKEND_URL`.
  So `/api/cities` → `BACKEND_URL/cities`. No CORS needed, and the backend URL stays server side.
- JSON shapes are in `src/lib/api/types.ts` — **draft, to be agreed with the backend team**.
- With `NEXT_PUBLIC_USE_MOCKS=true`, `src/lib/api/mocks.ts` answers instead. A banner
  says so on every page. Mocks are for development only, never for the demo.

## Design system (direction C2 „Скала“)

- Colours, radii and type sizes live in `src/design/tokens.ts` (plain TS, so the Expo app can reuse them).
  Dark is the default; light switches on automatically from the phone/OS setting.
- Tailwind utilities: `bg-bg`, `bg-surface`, `border-line`, `text-fg`, `text-muted`, `text-accent`,
  `bg-accent`, `text-on-accent`, `text-hot` (`hot` = overpaying). Font: Manrope.
- Components in `src/components/ui/`: `HeroNumber` (the one huge number per screen), `PriceScale`
  (stores as dots from cheap to expensive), `ButtonLink` / `Button`, `StatusIcon` + `STATUS_LABEL`
  (receipt statuses, never colour alone), `Logo`, `Mascot`.
- Logo and avatar: see `public/brand/README.md` and `src/design/brand.ts`.

## Structure

- `src/app/` — routes: `/` (city + entry), `/basket`, `/receipt`, `/audit`
- `src/components/` — shared components (`CityPicker`, `MockBanner`)
- `src/lib/api/` — API client, types, mocks
- `src/lib/city.ts` — selected city, shared across screens (`useCityCode`, `setCityCode`)
- `src/lib/format.ts` — display formatting (`formatEur`, `formatDate`); no money arithmetic
