# Houstillion plan

Combined from three investigations on 2026-12-21: how Krillion works, the app architecture, and a development plan. This plan is meant to change as we go.

## What we learned from Krillion

Krillion is the genre model. Its design is worth learning from; its name, art, tier names and text are not ours to use.

- **Round:** 7 prompts a day, the same for everyone, 25 seconds each, with a 3-second preview before the timer starts. You can retry within the 25 seconds, and the first accepted answer locks the round. If time runs out, whatever is typed gets submitted. The timer can't be turned off. One scored run per day.
- **Scoring:** 10 / 15 ("Too Clever", a decoy tier for the go-to "obscure" pick) / 30 / 60 / 85 / 100 (one hand-picked "gem" per prompt). Each point is 10 m of depth, and 700 is the maximum.
- **Rarity:** mostly a familiarity database (how often a word or name appears in what people read and write), sometimes IMDb or Goodreads counts, with LLM help and a manual pass. It is not computed live from players. When the creator fixes an answer list, past results are re-scored.
- **Validation:** done on the server against curated lists; the browser never sees the answers. Autocorrect was so generous that players typed "James" into every prompt, and a streamer scored 5 Deep Cuts blindfolded. The fix was a correction preview and "check your spelling" for close misses.
- **After play:** the full answer list by tier, how many players gave each answer (only after you've played), "better than X% of players", streaks, and an emoji share grid.
- **Complaints:** exploitable autocorrect, valid answers missing, rarity that feels arbitrary, very uneven prompt breadth, a stressful timer.
- **NYC spin-offs:**
  - **Newyorkcillion:** a near-clone. Its best idea is a **"Didn't count, think it should?"** list on the results screen.
  - **Doomscrillion NYC:** ranks answers by Wikipedia page views (the method we're using now) and lets you turn the timer off. It shows the method's weaknesses: answer lists are public JSON, Wikipedia redirects create bad aliases, and page views produce strange "obvious" answers.

### Takeaways for us
1. Answer sets must be **complete and bounded**. Missing answers are the top fairness complaint.
2. Typo handling must be **strict and confirmed**: "Did you mean Montrose?" with a tap to confirm. No silent auto-correct.
3. **Rarity needs a human signal.** Page views alone give odd results. A recall survey, then real player answers, should set the obvious answers; page views only order the long tail.
4. **Explain rejections.** "Katy is its own city" beats "not on the list". Let players report answers that should count.
5. **Make what comes after the answer rewarding:** what you could have said, and how common your answer was.

## Architecture decisions

| Topic | Decision | Why |
|---|---|---|
| Hosting | Static site on GitHub Pages through the single-prompt and daily stages | Free, nothing to run |
| Backend | None until real player stats. Then one Cloudflare Worker with a D1 database (free tier) | Simplest option that fits hobby traffic; Firebase's free write cap is too low |
| Client | Plain JavaScript as ES modules, no framework or bundler. `package.json` with no dependencies, only `node --test` | 3 screens and 1 input don't need a framework |
| Answer checking | In the browser for now | No prizes or leaderboard, so cheating only hurts the cheater. Move it to the Worker if we add leaderboards or public stats (it can reuse `match.js`) |
| Data | One folder per prompt: `data/prompts/<id>/` with `answers.json` (generated, committed), `overrides.json` (hand decisions), `REVIEW.md` and `raw/` | Reviewable in PR diffs, rebuildable |
| Schema | Each answer has a stable `id`, `name`, `aliases`, `points`, `prior` (what page views or hand tiers say), `observed` (survey or player counts), `sources` and `notes`. Each prompt also has `rejects` (wrong answers that get an explanation) | A score can always be explained; stats survive renames |
| Rarity formula (later) | Expected share from the prior, blended with observed counts: `p = (count + 100 × prior_share) / (N + 100)`. Tier from share: ≥10% → 10, ≥3% → 30, ≥1% → 60, ≥0.25% → 85, else 100. Moves at most one tier per update; hand locks win | Stable, and real data takes over as it grows |
| Deploy | GitHub Actions: tests must pass before Pages deploys; `raw/`, `scripts/` and REVIEW files stay out of the public site | Broken builds never ship |

Data loads with `fetch()`, so local preview needs `python3 -m http.server` instead of double-clicking `index.html`.

## Milestones

Each milestone gets its own branch and PR, with the "Done when" list as a checklist. Each merge is tagged.

### M0: Safety net (small)
- Tag the current live MVP as `v0.1.0-mvp`.
- Commit the neighborhood data work and build script.
- Add CI (node tests + a Python compile check) and the Wikipedia CC BY-SA attribution.
- **Done when:** CI is green and the live site is unchanged.

### M1: Neighborhood data v2 (large, 2–3 review rounds with you)
- Move the data to `data/prompts/neighborhoods/` and add the new schema (ids, prior, rejects, version).
- **Fix known data bugs:**
  - Freedmen's Town becomes an alias of Fourth Ward.
  - Decide merges: Montrose/Neartown, Museum District/Museum Park, Clear Lake/Clear Lake City, Hobby.
  - Rename "Clear Lake City" to "Clear Lake".
  - Fix the "Clear Lake" override key that never applied.
  - Drop ", Harris County" and " TX" aliases.
  - Make the build fail when an override key matches nothing.
- Pin the page-view window in a config file so rebuilds don't quietly change scores.
- **Rejects with reasons:** Katy, Sugar Land, Pearland, Bellaire, West University Place, Pasadena, The Woodlands, Spring, Cypress, Humble, Memorial Villages, Jersey Village and others.
- **Rarity fix:**
  - Places with no Wikipedia article default to 85, not 100.
  - Hand overrides set well-known places like Hobby, the Astrodome and Museum Park.
  - 100 points only by your explicit decision.
  - Optional: a second "how often is this mentioned" signal (Wikipedia search hits, OpenStreetMap presence).
- **Recall survey:** a Google Form, "List every Houston neighborhood you can think of (2 minutes)", sent to 15–25 Houstonians. Survey counts set the common answers; page views order the rest.
- **Review loop:** the build writes `review.csv`. You set `owner_points` in a spreadsheet and the next build applies them. REVIEW.md shows what changed since the last build.
- **Tests:** a golden fixture of about 40 inputs that must be accepted (e.g. "the heights", "eado", "galleria", "hobby") and about 20 that must be rejected; a check that no alias belongs to two answers; and a fuzzy-collision report.
- **Done when:**
  - Under ~20% of answers score 100, each confirmed by you.
  - Montrose, Heights, Midtown, Downtown, Third Ward, River Oaks and Galleria score 10 or 30.
  - At least one review round is done.

### M2: "Neighborhood Dive", a single-prompt game replacing the MVP (large)
- Split `game.js` into modules (`state`, `match`, `scoring`, `data`, `ui`). Retire the 20 hand-made prompts; they stay recoverable from the `v0.1.0-mvp` tag.
- **Feedback for every outcome:**
  - exact match;
  - alias ("Galleria → Uptown");
  - typo, which asks "Did you mean Montrose?" and needs a tap to confirm;
  - near miss with a reason ("Bellaire is its own city");
  - not on the list;
  - timeout;
  - pass.
- **Reveal:**
  - your tier and a one-line blurb;
  - "most people say…";
  - 3 deep cuts you could have said;
  - the full list grouped by tier.
- A "found 14 of 2xx neighborhoods" collection, so replays have a purpose without daily content.
- **Done when:** every feedback state works, 3–5 friends play 10 rounds each with no well-known neighborhood wrongly rejected, and it works well on a phone.

### M3: "This should count" reports (small–medium)
- A button on rejected answers sends the typed text to a Google Form (no server). A triage script groups reports and suggests an action: add an alias, add an answer, add a reject, or ignore. You decide; it never edits data itself.
- **Done when:** a friend's report becomes an accepted answer after a rebuild.

### M4: Prompts 2–7, one at a time (medium each)
- When adding prompt #2, move the shared build code into `scripts/lib/`. Each prompt then gets a small source adapter.
- **Suggested order, picked for complete official sources:**

  | # | Prompt | Source | Notes |
  |---|---|---|---|
  | 2 | Houston mayors | Wikipedia list (~60) | Tests last-name matching |
  | 3 | Bayous | Harris County Flood Control + Wikipedia | Small closed set |
  | 4 | METRORail stations | METRO's GTFS feed | Fully official list |
  | 5 | Freeways and highways | Wikipedia | Alias-heavy (Katy Freeway = I-10) |
  | 6 | Astros all-time roster | Lahman database (free CSV) | ~1,000 players |
  | 7 | Your pick | — | Rockets, city parks, Fortune 500 HQs, … |

- Avoid open-ended prompts with no complete source (restaurants, streets, celebrities) until the reports loop is proven.

### M5: Daily 7 and sharing (medium)
- A reviewed `schedule.json` instead of random picks.
- Prompt variants built from existing data, so 7 a day doesn't need hundreds of datasets: "a neighborhood inside the Loop", "a Red Line station", "an Astro from 2017".
- Share text "Houstillion #N 🚀 412 ft" plus the emoji grid. Streaks, and a countdown to midnight Central.
- **Launch daily only once 4+ weeks are scheduled without repeats.** Otherwise start as a weekly dive.

### M6: Polish and launch (medium)
- Final Astros-palette pass and depth animation, with reduced-motion support.
- Accessibility: screen-reader announcements, contrast checks, keyboard play.
- Mobile: 16px inputs, keyboard handling, 44px tap targets.
- Privacy-friendly analytics, favicon and link previews.
- Launch to friends, then r/houston.

### M7 (optional, after real traffic): player stats
- A Cloudflare Worker and D1 database record which answer each player gave (no personal data, one per player per prompt per day).
- The reveal shows "8% of players said this". A weekly script blends counts into tiers through a PR you review.
- Recorded misses show what people type that isn't on the list.

## Decisions for you

| When | Decision | Suggested default |
|---|---|---|
| M1 | What counts as a neighborhood | Inside city limits; official super neighborhood names accepted but marked as such in the reveal; separate cities rejected with an explanation |
| M1 | Merge or keep separate (Montrose/Neartown, etc.) | Merge if a typical Houstonian treats them as the same place |
| M1 | Run the recall survey? Who gets it? | Yes, 15–25 people |
| M2 | One attempt per prompt, or retries within 25 s like Krillion | Retries within the timer; first accepted answer locks |
| M2 | Timer on by default, with an off switch? | Yes |
| M3 | Reports via Google Form now, or a backend? | Google Form |
| M4 | Prompt order and alias policy | As in the table above |
| M5 | Daily launch threshold, puzzle numbering, start date | 4+ weeks scheduled |
| M7 | Collect gameplay data at all? Custom domain? | Decide after launch |

## Deliberately postponed
Accounts and leaderboards, autocomplete (never: it gives answers away), map views, offline/PWA, frameworks or build tools, user-submitted prompts, monetization, a "Too Clever" decoy tier (revisit once real stats exist), and server-side answer checking (revisit with leaderboards).
