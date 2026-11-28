# frontend/ — the Ценко website

A one-page overview of the project: what Ценко is, what we found in the state data,
and a link to the mobile app (built separately with Expo). Next.js, TypeScript, Tailwind,
Bulgarian, works on desktop and phone. The page is fully static: it does not call the backend.

## Run locally

```bash
cd frontend
npm install
npm run dev     # http://localhost:3000
```

## Content

- Every number on the page lives in `src/content/facts.ts`, copied from the [VERIFIED] findings
  in the team brief, with its archive date. Fact-check there; change it there.
  Nothing marked [UNVERIFIED] or "re-check" goes on the page.
- Sections, in page order (`src/components/landing/`):
  `Hero` (headline + the butter price scale) → `Ticker` (daily numbers, reacts to scroll speed) →
  `Haystack` (pinned: one day of data as 4 393 dots, the broken rows light up) → `Findings`
  („Какво открихме“) → `HowItWorks` (pinned, scrolls sideways through three phone screens) →
  `Manifesto` (lights up word by word). Next: the download section (`#app`).

## Design system (direction C2 „Скала“)

- Colours, radii and type sizes: `src/design/tokens.ts` (plain TS, so the Expo app can reuse them).
  Dark is the default; light switches on automatically from the OS setting.
- Tailwind utilities: `bg-bg`, `bg-surface`, `border-line`, `text-fg`, `text-muted`, `text-accent`,
  `bg-accent`, `text-on-accent`, `text-hot` (`hot` = overpaying). Font: Manrope, with Bulgarian
  letterforms (`lang="bg"`).
- Animations: `motion` (MIT) for everything scroll-linked, plus `src/components/motion/Motion.tsx`
  (`RevealWords`, `FadeUp`, `CountUp`, `GrowBar`, `StrikeThrough`). Smooth scrolling: Lenis (MIT).
  With "reduce motion" on, Lenis is off, pinned sections become plain stacked sections, nothing moves.
- Logo and avatar: see `public/brand/README.md` and `src/design/brand.ts`.

## Kept for the mobile app

`src/lib/api/` (typed API client, draft contract types, mocks) and `src/lib/city.ts` are not used
by the website any more. They are kept so the Expo app can start from them.
