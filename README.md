# Metro Meet

A mobile website where two Delhi Metro commuters play a quick 2 to 10 minute game together: icebreaker cards, truth or dare, rock paper scissors lizard Spock, series trivia, would you rather, two truths and a lie. Two modes: side by side (one phone shows a QR, the other scans it) and one phone (pass it back and forth, works offline). A same-line mode shows how many people are on your line.

The look is the inside of a coach: a light steel page with dark amber LED dot-matrix panels. Details are in `docs/SPEC.md`.

## Run

```bash
npm install
npm run dev
npm run typecheck
npm test
```

The app builds and runs with no environment variables. Without Supabase, rooms fall back to a same-browser demo link and the live count is hidden. Without a PostHog key, analytics does nothing.

## Environment variables

Copy `.env.example` to `.env.local` and fill what you need. All are optional.

| Variable | Used for |
|---|---|
| `NEXT_PUBLIC_POSTHOG_KEY` | Public PostHog project key (`phc_...`). Turns analytics on. |
| `NEXT_PUBLIC_POSTHOG_HOST` | Defaults to `https://us.i.posthog.com`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL. Turns on realtime rooms and line presence. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key. |

## Identity and analytics

`src/middleware.ts` sets the `mm_vid` cookie (random UUID, one year, `SameSite=Lax`, `Secure` in production). PostHog starts with that id as its `distinct_id`, so one cookie is one unique user. Autocapture, pageviews and session recording are off. Only the named events in `src/lib/analytics.ts` are sent, and events queue in localStorage while offline.

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/migrations/0001_reports.sql` in the SQL editor. This creates the `reports` table and the `is_blocked` function.
3. Realtime needs no tables. Rooms use broadcast and the live count uses presence. Make sure Realtime is enabled for the project.
4. Put the project URL and anon key in the environment variables above.

## Adding a game

1. Create `src/games/<id>/` with `index.ts` (default-exports a `GameDef`), `reducer.ts`, `reducer.test.ts`, `View.tsx` and `View.module.css`.
2. The reducer must be pure and deterministic. Use `src/lib/prng.ts` for any randomness.
3. In one-phone mode the View receives `onePhone: true` and passes the acting seat as the second argument of `dispatch`. Use `PassPhone` between hidden inputs.
4. Put content in `src/content/*.json`.
5. Add the game to `src/games/registry.ts`.

Look at `/dev` for every shared component.

## Deploy

Deploy on Vercel as a normal Next.js project and set the env vars in the project settings. The service worker (`public/sw.js`) is registered only in production builds. It caches the app shell and static assets so `/solo` works offline after one visit.
