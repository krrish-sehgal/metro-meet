# Metro Meet — Plan

**What it is:** a website that makes a metro ride less boring by getting two commuters to play a quick game together.

**Goal:** add a human element to travel. Two strangers break the ice in two minutes, play, and move on (or keep talking).

**Format:** mobile website, no install, no signup.
**Status:** Draft v0.3
**City:** Delhi NCR · **First tester:** Krrish, in person, on the train

---

## 1. What changed from Green Light

| Green Light (old) | Metro Meet (new) |
|---|---|
| Site matches strangers, then they meet | You start with the person next to you; the site is the icebreaker |
| Phone OTP signup, name, age, gender | No signup. One anonymous cookie |
| Chat or game after meeting at a station | The game is the whole product |
| One line, one time window, 30–40 recruited users | Any line, any time, whoever is beside you |
| No location of any kind | Line picker + optional self-declared station |

---

## 2. Versions at a glance

| Version | What it is |
|---|---|
| **v0** | Anonymous quick games for two. Side by side via QR, or with someone on the same line. Retro look. |
| **v1** | Profiles, a network of people you have played with, quick chat, "someone you know is on the Yellow Line" pings, music / reels / watch-together icebreakers. **Not being built now. Revisit after v0 results.** |

---

## 3. v0 user flow

### 3.1 First visit

1. Site opens straight to the home screen. No login wall.
2. A cookie with a random ID is set so a returning visitor counts as the same person. One-line notice at the bottom: "We use one cookie to remember this device. No name, no number."
3. Home screen asks one thing: **"Which line are you on?"** (Red, Yellow, Blue, Green, Violet, Pink, Magenta, Grey, Aqua, Airport).
4. After picking a line, the user sees the live count for that line and two buttons:
   - **Play with someone next to me**
   - **Play with someone on this line**

### 3.2 Side by side (the main mode)

1. Tap **Play with someone next to me**.
2. Screen turns into a big card to show the other person: **"Are you on Metro Meet?"** with a QR code and a rotating icebreaker line under it.
3. The other person scans with their camera. The site opens on their phone and both are in the same room. No app, no signup on their side either.
4. Pick a game and a length: **2, 5 or 10 minutes**.
5. Play. When the timer ends: **Play again**, **Another game**, or **Done**.

**If the signal drops** (tunnels): the game offers **"Continue on one phone"** and switches to pass-and-play. There is also a **One phone** button up front for when the other person does not want to scan.

### 3.3 Same line (the experiment inside v0)

1. Tap **Play with someone on this line**. Optionally pick your current station and direction.
2. The user is marked **"up for a game"** for 20 minutes or until they turn it off.
3. If another person on the same line is also up for a game, both are paired and play remotely.
4. After the game both see **"Want to meet up and ride together?"** Only if both tap yes:
   - Each picks the station and platform they are at (typed or picked, never GPS).
   - The site suggests where to meet: the station of whoever is further up the line, on the platform.
5. Either person can leave at any point with one tap. Nothing about them is shown except the station they chose to share.

### 3.4 Live line view

- Per-line count: "12 people on Red Line right now", plus how many are up for a game.
- A retro line strip: the stations of the chosen line as dots, with a blip on stations where someone has shared one. Counts only, no identities.
- Real numbers only. If it is 1, it says 1.

---

## 4. Games in v0

Hard rule: **nothing longer than 10 minutes.** Every game is playable on one phone or two.

| Game | Length | How it plays |
|---|---|---|
| **Icebreaker cards** | 2 / 5 min | Take turns drawing a question to ask the other person. Decks: Light, Metro life, College, Deeper. |
| **Truth or Dare** | 5 / 10 min | Truths and metro-safe dares (nothing loud, nothing involving other passengers). |
| **Rock Paper Scissors Lizard Spock** | 2 min | Best of 5. The five-option version made famous by The Big Bang Theory. |
| **Series showdown** | 2 / 5 min | Quick-fire trivia on popular shows (Friends, Big Bang Theory, The Office, Indian web series). Own questions, no show artwork. |
| **Would You Rather** | 2 min | Both answer at once, then see if you matched. |
| **Two Truths, One Lie** | 5 min | Type three statements, the other guesses the lie. |

Snakes and Ladders is dropped from v0.

**Content needed:** about 150 icebreaker questions, 60 truths, 40 dares, 150 trivia questions, 80 would-you-rathers.

---

## 5. Design direction

- **Retro, not arcade cabinet.** Think old handheld / early home computer: pixel type for headings, a small fixed palette, chunky borders, simple two-frame animations, short blip sounds (off by default).
- **Metro line colours are the palette.** Picking Red Line tints the whole app red; Yellow tints it yellow.
- **Split-flap board** for the live count, like an old departure board.
- **Line strip map** in pixel style (section 3.4) as the hero of the home screen.
- Body text stays in a clean readable font. Pixel type is for headings and buttons only.
- Built for one-handed use while standing: large tap targets, bottom-anchored buttons.

Two or three static mockups of the home screen and the QR card get made and picked before the build starts.

---

## 6. Data and privacy

**Stored:**

- Random visitor ID (cookie)
- Line picked, and station only if the user shares one
- Events, sent to PostHog under the visitor ID (section 6.1)
- Reports (in Supabase, not PostHog)

**Not stored:** name, phone, email, GPS, photos, what people type inside games (Two Truths text lives in the room and is deleted when it closes).

The cookie is set by the server and lasts one year, so iPhone Safari does not clear it after 7 days.

### 6.1 PostHog

PostHog is the analytics store. One cookie = one unique user in PostHog.

- **Identity:** the server sets the `mm_vid` cookie (random UUID) on first visit. The page starts PostHog with that UUID as its `distinct_id` (PostHog's bootstrap option), so PostHog's unique-user count is the cookie count. PostHog's own browser cookie is not relied on, because Safari clears script-set cookies after 7 days and would count returning people as new.
- **Anonymous only:** no `identify` call with a name, phone or email. Nothing typed inside a game is ever sent.
- **Autocapture and session recording off.** Only the named events below are sent.
- **Key:** the public project key (starts with `phc_`), set as `NEXT_PUBLIC_POSTHOG_KEY` by Krrish. A personal API key is not needed for this.
- **Project:** a new PostHog project for Metro Meet, separate from the Elip one, so the two user counts never mix.

| Event | Properties |
|---|---|
| `site_opened` | `first_visit` (true/false), `referrer` |
| `line_picked` | `line` |
| `room_created` | `mode` (side_by_side / same_line / one_phone), `line` |
| `qr_joined` | `room_id`, `line` |
| `game_started` | `game`, `length_min`, `mode`, `room_id` |
| `game_finished` | `game`, `length_min`, `completed` (true/false), `room_id` |
| `play_again` | `game`, `room_id` |
| `fell_back_to_one_phone` | `game`, `room_id` |
| `up_for_game_on` | `line`, `shared_station` (true/false) |
| `same_line_paired` | `line`, `room_id` |
| `meetup_answer` | `answer` (yes/no), `room_id` |
| `meetup_confirmed` | `line`, `room_id` |
| `report_sent` | `room_id` |

One-phone games played with no signal queue their events and send them when the phone is back online.

**Dashboard:** unique users per day, returning users, the funnel `site_opened → room_created → qr_joined → game_started → game_finished`, games by type and length, and users per line.

---

## 7. Safety

Lighter than Green Light because the main mode is two people already standing together, but the same-line mode puts strangers in touch, so:

- "I am 18 or older" tick on first visit.
- Same-line pairing and meet-up both need a yes from both sides.
- Station is self-declared and optional. No GPS, no live tracking.
- **Leave** and **Report** buttons on every screen. A reported visitor ID is blocked from same-line mode.
- Dares are written to be metro-safe. No user-written dares in v0.
- Meet-up suggestions are always on the platform, never inside a coach, and never the women-only coach.

---

## 8. Build

- **Next.js** on Vercel, installable as a PWA so one-phone mode works with no signal.
- **Supabase**: Realtime for rooms and line presence, Postgres for reports and blocked visitor IDs.
- **PostHog** (`posthog-js`) for all analytics, keyed on the visitor cookie (section 6.1).
- Rooms are temporary and keyed by a short code inside the QR link.
- Game content lives in JSON files in the repo.
- Station list per line as a static file.
- No custom stats page. The PostHog dashboard covers visitors, returning visitors, rooms, games finished, per line.

Bluetooth is not possible from a website, so two-phone play needs internet. One-phone mode is the no-network path.

---

## 9. What v0 has to answer

| Question | How it is measured |
|---|---|
| Did anyone come? | PostHog unique users and returning users |
| Will a stranger scan and play? | QR joins per room created; Krrish's own tally of asks vs yeses |
| Do they finish a game? | Games finished / games started |
| Do they want more? | Play again taps, second game in same room |
| Will people on the same line play remotely? | Same-line pairings |
| Will they wait and meet? | Meet-up double-yes count, follow-up "did you meet?" |

**First test:** Krrish rides one line for an evening, asks the person next to him, plays a 2-minute game, moves to the next person. Target: 20 asks.

---

## 10. Out of scope for v0

- Profiles, accounts, phone OTP
- Chat or DMs
- Friends list / network
- GPS or automatic location
- Notifications
- Bluetooth, native app
- More than two players
- Payments

---

## 11. v1 ideas (parked)

Revisit only after v0 numbers are in.

- **Profiles** — name, avatar, college, a few interests.
- **Network** — after a game, both can add each other. Quick chat with people in your network.
- **Nearby ping** — "Someone you played with is on the Yellow Line right now." Opt-in on both sides, line-level only.
- **Phone-native icebreakers:**
  - **Song swap** — share what you are listening to, or trade one recommendation each.
  - **Reel swap** — send each other one reel and react.
  - **What are you watching** — share the show on your screen as a conversation starter.
  - **Watch together** — both press play at the same moment on your own phones and earphones, with a shared countdown and live reactions. (A website cannot control Netflix on a phone, so the sync is a countdown, or real sync for YouTube only.)
- More games, group rooms for 3–4 people.

---

## 12. Open decisions

1. Final retro look — picked from mockups.
2. Whether same-line mode ships on day one or a week after side-by-side mode, once there are enough people on a line to pair.
3. Domain name.
4. PostHog: new project for Metro Meet (planned) or reuse the Elip project.
