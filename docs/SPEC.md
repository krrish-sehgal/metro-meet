# Metro Meet — build spec

Mobile website where two Delhi Metro commuters play a quick 2–10 minute game together.
Product plan: `docs/PLAN.md`. Where this spec and the plan differ, this spec wins.

## Hard rules

- Never create or edit `.env*` files with values. Only `.env.example`. The app must build and run with NO env vars set.
- Do not touch anything outside this repository.
- Do not start dev servers or any long-running process, and do not run `next build` (several builders share this folder). Verify with `npx tsc --noEmit` (ignore errors in files you do not own that are simply missing because another builder has not written them yet) and `npx vitest run <your test files>`.
- Do not run any `git` command. Only create or edit files in the paths you own.
- Keep each file under ~600 lines. Split on real seams.
- No paid API calls. No new dependencies beyond: next, react, `@supabase/supabase-js`, `posthog-js`, `qrcode`, vitest (+ types).

## Stack

Next.js App Router + TypeScript. Plain CSS variables + CSS modules (no Tailwind, no UI kit). Supabase Realtime (broadcast + presence only). posthog-js. PWA (manifest + hand-written service worker precaching the app shell). Vitest for reducers.

## Design

Concept: the inside of a Delhi Metro coach. Clean, light, brushed-steel UI with ONE bold element: dark **LED dot-matrix display panels**, like the lit route strip above the coach doors. Retro and futuristic at once. Everything else stays quiet.

Tokens (`src/styles/tokens.css`):

- `--steel: #E6E9EC` page background · `--panel: #FFFFFF` cards · `--ink: #14181F` text · `--muted: #5B6472`
- `--glass: #1B2330` LED display panel background (ONLY for display panels) · `--led: #FFB000` amber LED · `--led-off: #2E3848` unlit dot
- Line colours are in `src/lib/lines.ts`. Picking a line sets `--line` and `--line-ink` on `<html>`; primary buttons, badges and lit station dots follow it. Before a line is picked `--line` is `--ink` and `--line-ink` is white.
- Type via `next/font/google`: **Doto** (dot-matrix) for display: numbers, screen titles, anything inside a display panel. **Instrument Sans** for all body and button text. Scale: 13 / 15 / 17 / 22 / 30 / 44 px. Body never under 15px.
- Shapes: display panels radius 6px with a subtle inner bezel; cards 14px; buttons 14px radius, min-height 56px; station dots are circles. Line badges are solid pills like station signage ("Red Line").
- Layout: phone-first single column, max-width 480px centred, left-aligned text, primary actions anchored at the bottom in thumb reach, safe-area insets, `100dvh` not `100vh`, inputs ≥16px font, `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`.
- Motion: ONE orchestrated moment: on home load the route strip's station dots light up one by one. Otherwise only motion answering a tap. Respect `prefers-reduced-motion`.
- Never: all-caps labels, small eyebrow labels above headings, monospace for data labels, arrows in buttons, middle-dot separated meta strings, gradients, box-shadow card grids, emoji as icons, a dark page background. Sentence case everywhere. Copy is plain and short, written for a college student standing in a train. Buttons say exactly what they do.

Components (`src/components/`, each with its own `.module.css`): `DisplayPanel`, `LedCount` (big Doto number + caption), `LedTicker` (one rotating line of LED text), `RouteStrip` (horizontally scrollable row of station dots + names for a line; dots lit where `byStation[index] > 0`; current station highlighted), `LineBadge`, `Button` (variants primary / secondary / quiet), `Card`, `Timer` (LED countdown mm:ss), `BottomBar`, `Sheet` (bottom sheet), `PassPhone` (interstitial "Pass the phone to player 2", tap to continue).

## Screens

1. `/` Home. First visit: "I am 18 or older" confirm + notice "We use one cookie to remember this device. No name, no number." Then "Which line are you on?" as a list of line badges. After picking (saved in localStorage, changeable): DisplayPanel hero with RouteStrip + LedCount ("12 on Red Line right now"; real presence only; hide the count when realtime is not configured), then buttons **Play with someone next to me** (`/host`), **Play with someone on this line** (`/line`), **Play on one phone** (`/solo`).
2. `/host` invite card to hold up: "Are you on Metro Meet?", QR of `<origin>/r/<code>`, the 5-character room code in Doto, a rotating opener line in an LedTicker. When a guest joins both go to the game picker.
3. `/r/[code]` guest join (works on a brand-new device: 18+ confirm inline, no line needed), then the room.
4. Room: game picker (game + length from that game's allowed lengths; host picks, guest watches live) → game view → end screen (**Play again**, **Another game**, **Done**). Leave / Report / sound toggle in a Sheet on every room screen.
5. `/solo` one-phone mode: same room UI on a local transport, works offline.
6. If realtime drops for more than 5s mid-game show **Continue on one phone**, converting the current state to local mode.
7. `/line` same-line mode (phase 4).

## Architecture

- `middleware.ts`: sets cookie `mm_vid` (random UUID, 1 year, `SameSite=Lax`, `Secure` in production, readable by JS) if missing. `src/lib/visitor.ts`: `getVisitorId()` on the client.
- `src/lib/analytics.ts`: `track(event, props)` over posthog-js. Init from `NEXT_PUBLIC_POSTHOG_KEY` / `NEXT_PUBLIC_POSTHOG_HOST` (default `https://us.i.posthog.com`) with `bootstrap: { distinctID: mm_vid }`, `autocapture: false`, `capture_pageview: false`, `disable_session_recording: true`, `persistence: 'memory'`. No-op when key unset. Events queue in localStorage while offline and flush when online. Event names are a TypeScript union, exactly the table in plan section 6.1.
- `src/lib/prng.ts`: seeded PRNG (`mulberry32`), `shuffle(arr, rng)`. Games use randomness only through it.
- `src/lib/transport/`: 
  ```ts
  type Status = 'connecting' | 'open' | 'lost' | 'closed';
  interface Transport {
    send(msg: unknown): void;
    onMessage(cb: (msg: unknown, fromVid: string) => void): () => void;
    onPeers(cb: (vids: string[]) => void): () => void;
    onStatus(cb: (s: Status) => void): () => void;
    close(): void;
  }
  ```
  `SupabaseTransport` (channel `room:<code>`, env `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`), `LocalTransport` (one phone, loopback), `TabTransport` (BroadcastChannel; used automatically for rooms when Supabase env is missing; UI shows the note "Demo link: works in this browser only").
- `src/lib/room/`: host-authoritative sync. Seats: `'a'` host, `'b'` guest. Any player dispatches an action → sent to host → host applies in order → host broadcasts `{ version, roomState }` snapshot → everyone renders the snapshot. Host sends a snapshot when a peer joins. Room state: `phase: 'lobby' | 'picking' | 'playing' | 'ended'`, `gameId`, `lengthMin`, `endsAt` (host clock; guest computes offset from a `hostNow` field in snapshots), `gameState`. Pure reducer `roomReduce(state, action, seat)` in `src/lib/room/reducer.ts` with tests; React hook `useRoom(transport, seat)` in `src/lib/room/useRoom.ts`.
- `src/games/types.ts`:
  ```ts
  type Seat = 'a' | 'b';
  type Length = 2 | 5 | 10;
  interface GameDef<S = any, A = any> {
    id: string; name: string; blurb: string; lengths: Length[];
    init(ctx: { seed: number; lengthMin: Length }): S;
    reduce(state: S, action: A, seat: Seat): S;          // pure, deterministic
    View: React.FC<{ state: S; seat: Seat; onePhone: boolean; dispatch(a: A, as?: Seat): void; timeLeftMs: number }>;
    isOver?(state: S): boolean;
  }
  ```
  `src/games/registry.ts` exports `games: GameDef[]`. Each game lives in `src/games/<id>/` (`index.ts`, `reducer.ts`, `reducer.test.ts`, `View.tsx`, `View.module.css`). Content is JSON in `src/content/`. In one-phone mode the View gets `onePhone: true`, shows both seats' inputs in turn using `PassPhone` between hidden inputs, and passes the acting seat as the second argument of `dispatch`.
- `src/lib/lines.ts` + `src/content/stations.json`: already written. Do not rewrite.
- `src/lib/presence.ts`: channel `line:<id>`; payload `{ vid, station?: number, upForGame: boolean }`; hook `useLinePresence(lineId)` → `{ configured, total, upForGame, byStation: Record<number, number> }`.
- Reports: `supabase/migrations/0001_reports.sql` (table `reports`: id, created_at, reporter_vid, reported_vid, room_code, reason; RLS: anon INSERT only; `security definer` function `is_blocked(vid text) returns boolean`, true when a vid has reports from ≥2 distinct reporters). `src/lib/reports.ts`: `sendReport(...)`, `isBlocked(vid)`; no-op / false without Supabase env. Never run the migration.

## Games

| id | Name | Lengths | Rules |
|---|---|---|---|
| `icebreaker` | Icebreaker cards | 2, 5 | Decks Light / Metro life / College / Deeper. Take turns drawing a card and asking the other person. Either can skip. |
| `truth-or-dare` | Truth or dare | 5, 10 | Turn player picks truth or dare, gets a card, taps Done or Skip (max 2 skips each). Dares are metro-safe: quiet, no other passengers involved. |
| `rpsls` | Rock paper scissors lizard Spock | 2 | Both pick secretly, reveal together with the rule sentence ("Paper disproves Spock"). First to 3. |
| `series-showdown` | Series showdown | 2, 5 | TV trivia, 4 options, both answer each question, faster correct answer scores more. Original questions, no show artwork. |
| `would-you-rather` | Would you rather | 2 | Both answer secretly, reveal, count matches. |
| `two-truths` | Two truths, one lie | 5 | Each writes 3 statements and marks the lie; the other guesses. 2 rounds each. Typed text stays in room state only, never tracked. |

Content: nothing sexual, invasive, political or religious. Indian college-student context.

## Shared contracts (already written, do not change): `src/games/types.ts`, `src/games/registry.ts`, `src/lib/prng.ts`, `src/lib/lines.ts`

Each game's `src/games/<id>/index.ts` default-exports its `GameDef`.

## Component props (the shell builder implements exactly these; everyone else imports them)

All from `@/components/<Name>` as named exports, e.g. `import { Button } from '@/components/Button'`.

```ts
Button:       { variant?: 'primary' | 'secondary' | 'quiet'; href?: string; onClick?(): void; disabled?: boolean; type?: 'button' | 'submit'; full?: boolean /* default true */; children: ReactNode }
Card:         { children: ReactNode; className?: string }
DisplayPanel: { children: ReactNode; label?: string /* aria-label */; className?: string }
LedCount:     { value: number | string; caption: string }
LedText:      { children: ReactNode; size?: 'sm' | 'md' | 'lg' }   // amber Doto text, for use inside a DisplayPanel
LedTicker:    { lines: string[]; intervalMs?: number }
RouteStrip:   { line: Line; byStation?: Record<number, number>; current?: number; animate?: boolean; onPick?(index: number): void }
LineBadge:    { line: Line; size?: 'sm' | 'md' }
Timer:        { ms: number }                                      // LED mm:ss
BottomBar:    { children: ReactNode }                             // sticky bottom action area with safe-area padding
Sheet:        { open: boolean; onClose(): void; title: string; children: ReactNode }
PassPhone:    { to: string /* "Player 2" */; onContinue(): void }  // full-area interstitial
Screen:       { title?: string; right?: ReactNode; children: ReactNode }  // page wrapper: max-width column, padding, optional header row
ChoiceGrid:   { options: { id: string; label: string; hint?: string }[]; selected?: string; onPick(id: string): void; columns?: 1 | 2; disabled?: boolean }
ScoreBar:     { a: number; b: number; labelA?: string; labelB?: string; target?: number }
```

Other shared modules:

```ts
// src/lib/visitor.ts
getVisitorId(): string
// src/lib/analytics.ts
track(event: EventName, props?: Record<string, string | number | boolean>): void
// src/lib/sound.ts   (off by default; no-op when off)
blip(kind: 'tap' | 'reveal' | 'win' | 'tick'): void;  isSoundOn(): boolean;  setSoundOn(on: boolean): void
// src/lib/supabase.ts
getSupabase(): SupabaseClient | null     // null when env is missing
// src/lib/room/useRoom.ts
useRoom(opts: { code: string; seat: Seat; mode: 'remote' | 'local' }): { room: RoomState; status: Status; peers: number; dispatch(action: RoomAction, as?: Seat): void; timeLeftMs: number; goLocal(): void }
// src/components/room/RoomScreen.tsx
RoomScreen: { code: string; seat: Seat; mode: 'remote' | 'local'; lineId?: LineId }   // the whole picker → game → end flow
```

Game Views may use any component above, plus the tokens in `src/styles/tokens.css` via CSS variables (`--steel --panel --ink --muted --glass --led --led-off --line --line-ink`, font variables `--font-display` (Doto) and `--font-body`, sizes `--fs-13 --fs-15 --fs-17 --fs-22 --fs-30 --fs-44`, spacing `--sp-1`..`--sp-6` = 4/8/12/16/24/32px, radii `--r-panel` 6px `--r-card` 14px).
