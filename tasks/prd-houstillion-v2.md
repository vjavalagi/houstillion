# PRD: Houstillion v2, a weekly Houston rare-answer trivia game

## 1. Introduction

Houstillion is a Houston trivia game in the style of Newyorkcillion (newyorkcillion.com), itself based on Krillion. Each prompt asks the player to name one thing, for example "Name a Houston neighborhood". Any correct answer counts, but the rarer the answer, the more points it scores and the deeper the player "dives".

v2 is a full rebuild from scratch. It replaces the current prototype entirely. It has:

- **5 prompts per week**, the same for everyone, changing every Monday at midnight Houston time.
- **A small backend** that judges answers (so answer lists are never sent to the browser), records each player's run, and shows player stats such as "top 12%" and "31% of players said Montrose".
- **Rarity computed from data, then a manual pass**, the way Newyorkcillion and Krillion describe it: an answer's tier comes from how often it turns up in what people read and write, not from what other players type.
- **Only verifiable prompts.** A prompt is used only if its answer list comes from an official record with a clear yes/no rule, and its rarity comes from measured numbers. Every prompt must pass an admission check before it can be scheduled (section 5).
- **Unknown answers are never called wrong.** If the game doesn't recognize an answer, it says so, logs it for review, and lets the player keep trying. Real answers found in the log are added for future weeks.

### How Newyorkcillion works (the model we follow)

Gathered from its public page code and the Krillion developer's own answers:

- Every prompt is written by hand. Its answer list comes from merging and cleaning every source the prompt needs (lists, encyclopedias, official data).
- Each answer gets one or more **signals**: Wikipedia page views, transit ridership, area, capacity, height, counts, or a manual value. Each prompt picks which signals matter and how much.
- The signals produce a **predicted share of players** who would give that answer, and the share sets the **tier**.
- Two tiers are hand-picked:
  - **Too Clever** (15 points) is the go-to "obscure" pick that isn't actually obscure, a trap.
  - **The gem** (100 points) is one answer per prompt. It is not necessarily the rarest: it is the most satisfying answer to land on that at least a few players will get.
- A miss, a pass or running out of time scores 0.

## 2. Goals

- A complete, playable weekly game: 5 prompts, 25 seconds each, one scored answer per prompt.
- Answer lists that come from official, complete sources, so that a fair answer is rarely missing.
- Rarity that can be defended with data: every computed tier traces back to measured numbers stored with the answer.
- Rarity tiers that feel right to a Houstonian: obvious answers score low, real deep cuts score high.
- Answers are judged on the server, so players cannot read the answer list in the browser.
- Player stats after each run: score percentile among the week's players and what share of players gave each answer.
- Adding next week's 5 prompts is a documented, repeatable workflow.
- Every story has automated checks (TypeScript typecheck and tests) so the Ralph loop has feedback.

## 3. Glossary

| Term | Meaning |
|---|---|
| Prompt | One question, e.g. "Name a METRORail station". |
| Answer | One accepted thing for a prompt, with its canonical name and aliases. |
| Alias | Another accepted way to say an answer ("EaDo" for East Downtown). |
| Near miss | A wrong answer the game explains instead of just rejecting ("Bellaire: its own city, not part of Houston"). |
| Signal | A number measuring how familiar an answer is (page views, ridership, ...). |
| Predicted share | Estimated fraction of players who would give that answer. Sets the tier. |
| Tier | Points band: 10, 15, 30, 60, 85 or 100. |
| Week | Monday 00:00 to the next Monday 00:00 in America/Chicago. Each week has an id like `2027-W02` (ISO week). |
| Run | One player's play through the week's 5 prompts. |
| Official run | A player's first completed run of a week. Only official runs count in stats. |
| Admission check | The automated test a prompt must pass before it can be scheduled (section 5). |
| Unmatched answer | Text a player submitted that matched no answer and no near miss. Logged anonymously for weekly review. |
| Evidence | The numbers and reasons behind an answer's tier, stored on the server and in REVIEW.md, never shown to players. |

## 4. Game Rules

- **Weekly set.** Every player gets the same 5 prompts for the week, in the same order.
- **Rounds.** Each prompt has a 25-second timer. The player types an answer and submits.
  - **Accepted (exact or alias):** the answer locks in and the round ends.
  - **Possible typo:** the game asks "Did you mean Montrose?". Yes locks it in. No lets the player keep typing. The timer keeps running.
  - **Near miss:** the game shows the reason ("Bellaire: its own city, not part of Houston") and the player may try again while time remains.
  - **Not recognized:** the game says "We don't have that one. We've logged it for review." and the player may try again while time remains. The text is logged (without the player id) so missing answers can be added for future weeks. It is never called wrong.
  - **Pass** ends the round with 0. **Timer reaching 0** ends the round with 0.
- **Score.** The sum of the 5 rounds' points, 0 to 500.
- **Depth zones** by total score: Skyline 0–105, Street Level 106–180, The Tunnels 181–250, The Bayou 251–320, The Deep 321–500.
- **Replays** are allowed. Only the first completed run of the week is official and counts in stats. The results screen says which.

### Tiers

| Points | Tier | Emoji | Meaning | How it is set |
|---|---|---|---|---|
| 10 | Tourist | 🤠 | the obvious answer | predicted share ≥ 2% |
| 15 | Too Clever | 📦 | the go-to "obscure" pick that isn't | by hand |
| 30 | Commuter | 🚗 | solid, past the obvious | predicted share ≥ 0.5% |
| 60 | Local | 🌮 | niche but known | predicted share ≥ 0.15% |
| 85 | Native | 🛶 | a deep cut | anything below |
| 100 | Houstillion | 🚀 | the gem | by hand, exactly one per prompt |
| 0 | Out-of-Towner | 🧳 | miss, pass or time out | |

Names, emojis and zone names are placeholders until confirmed (see Open Questions).

## 5. Prompt Data Standard

A prompt can be scheduled only if it passes all five checks below. The first four are automated in `npm run check:prompt <id>` (US-010). The fifth is done by a person before launch.

| Check | Rule | How it is checked |
|---|---|---|
| 1. Official source | The answer list comes from an official record (a government body, a league, or an official registry), or from a reference list that cites one. The source, its URL and the date it was retrieved are recorded in the prompt file. | `source` field present and complete |
| 2. Clear yes/no rule | One sentence decides whether something counts, e.g. "played at least one MLB game for the Colt .45s or Astros". | `rule` field present |
| 3. Measured rarity | At least one signal is a measured number, not a judgment, and at least 90% of answers have a value for it. There is no manual familiarity score; hand decisions are limited to the trap, the gem and a few point fixes, each with a reason. | coverage computed in the build |
| 4. Signals agree | When a prompt has two or more signals, the ranks they give must broadly agree (Spearman correlation ≥ 0.4 between each pair). Strong disagreement means the rarity is noise. | correlation computed in the build |
| 5. Spot test | Before launch, at least 3 Houstonians each name 5 answers without looking. Any real answer missing from the list must be added, or the prompt is held. | `spotTest` recorded in overrides |

A prompt that fails is not played. It is either fixed (a better source or signal) or parked in section 13 with the reason.

## 6. Week 1 Prompts (launch set)

Week 1 mixes five categories, the way Newyorkcillion does. Every prompt uses a closed, official answer list and at least one hard-number signal, like Newyorkcillion's ridership, acreage and height signals.

| # | Prompt | Category | Answer list (official source) | Signals | Yes/no rule |
|---|---|---|---|---|---|
| 1 | Name a Houston neighborhood | geography | City of Houston's 88 super neighborhoods (Planning & Development), plus Wikipedia "List of neighborhoods in Houston" and Category:Neighborhoods in Houston | Houston-corpus mentions, page views | a neighborhood inside Houston city limits on one of those lists |
| 2 | Name a Houston-area high school | education | NCES Common Core of Data (every public school) and NCES Private School Survey, 9-county Houston metro | enrollment, Houston-corpus mentions, page views | an open campus that serves grade 12 in the 9 counties |
| 3 | Name a Houston skyscraper | landmarks | Wikipedia "List of tallest buildings in Houston" (main ranked table, which cites the Council on Tall Buildings and Urban Habitat) | height, page views, Houston-corpus mentions | a completed building in that table |
| 4 | Name a Houston park | outdoors | Houston Parks and Recreation Department (HPARD) Park Inventory (382 parks, February 2025, with acreage) | acreage, page views, Houston-corpus mentions | a park on the HPARD inventory |
| 5 | Name a Houston Astros (or Colt .45s) player | sports | Chadwick Baseball Bureau's Baseball Databank (every MLB appearance), plus Wikipedia Category:Houston Astros players for the latest season | games played for Houston, page views | played at least one MLB game for the Colt .45s or Astros |

**Why these:** each has a complete official list and a measured number behind its rarity. Height and acreage are the same kind of signal Newyorkcillion uses for its buildings and parks prompts. Neighborhoods and high schools are personal (everyone has theirs), and the Astros are core Houston identity.

**Backlog for later weeks** (must pass the data standard before use): METRORail stations (closed list; per-station ridership still to be checked), cities in Greater Houston (Census population), mayors of Houston, Houston Rockets / Texans / Oilers players (games played), bayous (Harris County Flood Control District watersheds), shopping malls, music venues (capacity), freeways.

**Parked (failed the standard):** coffee shops and rappers from Houston. See section 13.

### Prompt-specific rules

- **Neighborhoods:** the 88 official super neighborhoods set the boundary: an answer outside the city (Bellaire, Pasadena, The Woodlands) is a near miss with a reason.
- **High schools:** a "high school" is a campus that serves grade 12. Public and private both count. Answers are accepted with or without "High School", "HS" or "High" ("Lamar", "Lamar High", "Lamar HS"). Many names repeat across districts (Memorial, Westside, Lamar), so a shared name goes to the most familiar school, and the reveal says which ("Memorial → Memorial High School, Spring Branch ISD"). Middle schools, colleges and closed schools are near misses or exclusions with reasons.
- **Skyscrapers:** current and former names are both accepted ("Williams Tower" or "Transco Tower"; "JPMorgan Chase Tower" or "Texas Commerce Tower"). Buildings under construction, demolished buildings and buildings outside the table are near misses with a reason. The Astrodome and stadiums are near misses: "a stadium, not a skyscraper".
- **Parks:** "Park" is optional ("Hermann", "Memorial"). Parks run by Harris County, the state or a private group, and not on the HPARD inventory, are near misses with the owner named ("Terry Hershey Park: a Harris County park"). If a famous city-owned park is missing from the inventory (for example one run by a conservancy), it is added in `extra` with a source note.
- **Astros:** a "people" prompt: unique last names are accepted ("Altuve"), suffixes like Jr. are optional, and a last name shared by several players requires the full name.

## 7. User Stories

Stories are in build order. Each one must be completable in one focused session. "Typecheck passes" means `npm run typecheck`. "Tests pass" means `npm test`.

### Phase 0: Foundation

### US-001: Fresh project scaffold
**Description:** As a developer, I want a clean TypeScript project so that v2 starts with no leftover prototype code.

**Acceptance Criteria:**
- [ ] Remove the prototype: `index.html`, `styles.css`, `js/`, `tests/`, `package.json`, `data/`, `scripts/build_neighborhoods.py`, `docs/PLAN.md`. Keep `scripts/ralph/`, `.claude/`, `tasks/`, `.gitignore`, `README.md`.
- [ ] Add `package.json` with scripts `dev`, `build`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`), `build:prompt`
- [ ] Add TypeScript (strict), Vite, Vitest, Wrangler and Hono as dependencies
- [ ] Folder layout: `src/shared/` (code used by both sides), `src/worker/` (backend), `src/web/` (frontend), `pipeline/` (data build scripts), `data/` (generated answer files and weekly schedule)
- [ ] One placeholder test passes
- [ ] README replaced with a short v2 overview and the commands above
- [ ] Typecheck passes
- [ ] Tests pass

### US-002: Data schema
**Description:** As a developer, I want one schema for prompts and answers so that the pipeline, server and tests agree on the format.

**Acceptance Criteria:**
- [ ] `src/shared/schema.ts` defines, with zod:
  - `Tier`: `tourist | too-clever | commuter | local | native | gem`
  - `Signal`: `{ source, value, asOf }`
  - `Answer`: `{ id, name, aliases, signals, familiarity, predictedShare, tier, points, tierSource: computed | trap | gem | override, notes?, fact? }`. `signals`, `familiarity`, `predictedShare` and `notes` are the answer's evidence: server-only, never sent to the browser.
  - `NearMiss`: `{ name, aliases, reason }`
  - `PromptFile`: `{ id, text, category, people, ambiguity: most-familiar | reject, stripWords, built, source: { name, url, authority, retrieved }, rule, sources, credits, answers, nearMisses, admission }`
  - `Signal.source` is a measured source only (`page-views`, `houston-mentions`, `enrollment`, `height`, `acreage`, `games-played`, ...). There is no manual familiarity signal.
  - `admission`: the result of the admission check (coverage per signal, correlation per signal pair, spot-test status)
  - `Schedule`: list of `{ weekId, promptIds }`
- [ ] Each type exported both as a zod schema and a TypeScript type
- [ ] Tests: a valid sample parses; a prompt file with two gems, or a points value that does not match its tier, fails
- [ ] Typecheck passes
- [ ] Tests pass

### US-003: Text normalization and exact matching
**Description:** As a player, I want small differences in how I type an answer to be forgiven so that "the heights" and "Houston Heights" both count.

**Acceptance Criteria:**
- [ ] `src/shared/match.ts` exports `normalize(text, stripWords)`: lowercase, accents removed, `&` → "and", punctuation removed, leading "the" removed, prompt strip words removed (e.g. "houston"), spaces squashed
- [ ] `buildIndex(prompt)` builds a lookup from every name and alias, with and without strip words
- [ ] A key shared by two answers follows the prompt's `ambiguity` setting: `reject` removes it from both, `most-familiar` gives it to the answer with the higher familiarity
- [ ] `exactMatch(index, text)` returns the answer, and whether the text was its own name or an alias
- [ ] Tests cover: case, accents ("Peña" = "pena"), "&", leading "the", strip words, aliases, both ambiguity modes
- [ ] Typecheck passes
- [ ] Tests pass

### US-004: Typo tolerance and people names
**Description:** As a player, I want a "did you mean?" for small typos and last names for people so that I'm not punished for spelling.

**Acceptance Criteria:**
- [ ] Edit distance where swapping two neighbouring letters counts as one edit ("Montrsoe" → "Montrose")
- [ ] Allowed edits by key length: 4 or fewer characters 0, 5–8 characters 1, more than 8 characters 2
- [ ] `fuzzyMatch` returns the single closest answer within tolerance, or nothing if two answers tie
- [ ] For prompts with `people: true`, a unique last name (3+ letters) matches its person; suffixes jr, sr, ii, iii and iv are optional
- [ ] Tests cover typos, transpositions, ties, short words with no tolerance, unique and shared last names
- [ ] Typecheck passes
- [ ] Tests pass

### US-005: Judge function with near misses
**Description:** As a player, I want wrong answers explained when they are close so that I learn why "Bellaire" doesn't count.

**Acceptance Criteria:**
- [ ] `judge(prompt, text)` returns one of: `exact`, `alias`, `typo` (needs confirmation), `near-miss` (with reason), `none`
- [ ] Order: exact answer → exact near miss → fuzzy answer → fuzzy near miss → none
- [ ] Empty or whitespace-only text returns `none` without throwing; text longer than 80 characters is cut to 80
- [ ] Tests cover every outcome
- [ ] Typecheck passes
- [ ] Tests pass

### US-006: Rarity engine
**Description:** As a game designer, I want tiers computed the same way for every prompt so that rarity is consistent and explainable.

**Acceptance Criteria:**
- [ ] `src/shared/rarity.ts` exports `assignTiers(answers, weights, options)`:
  - each signal is converted to a percentile among answers that have it (ties share the average)
  - familiarity = weighted average of an answer's available percentiles, renormalized over the signals it has
  - answers sorted by familiarity; predicted share = (1 / rank^alpha) / Σ(1 / k^alpha), alpha default 1.15
  - tier from share: ≥ 2% tourist, ≥ 0.5% commuter, ≥ 0.15% local, otherwise native
- [ ] `applyOverrides(answers, overrides)` sets trap answers to 15, sets the gem to 100, applies point fixes, and records the computed tier and the reason in `notes`
- [ ] It throws if an override names an answer that doesn't exist, or if there isn't exactly one gem
- [ ] Tests with a small made-up answer set check shares sum to 1, tier boundaries, and overrides
- [ ] Typecheck passes
- [ ] Tests pass

### Phase 1: Answer-data pipeline

### US-007: Wikipedia client with cache
**Description:** As a developer, I want a polite, cached Wikipedia client so that builds are repeatable and don't hit rate limits.

**Acceptance Criteria:**
- [ ] `pipeline/wiki.ts` calls the MediaWiki action API with a descriptive User-Agent (no personal details)
- [ ] Responses cached on disk in `data/prompts/<id>/raw/`, keyed by request; `--refresh` ignores the cache
- [ ] Retries HTTP 429 and 5xx with exponential backoff (6 attempts); at least 1 second between requests
- [ ] Helpers: page wikitext (following redirects), category members, redirects to a page, page views over 60 days (10 titles per request)
- [ ] Tests run against saved fixture responses, with no network
- [ ] Typecheck passes
- [ ] Tests pass

### US-008: Shared familiarity signals
**Description:** As a game designer, I want reusable signals so that every prompt can measure familiarity the same way.

**Acceptance Criteria:**
- [ ] `pageViews(titles)` returns the median daily views over 60 days. The window end date is saved with the cache so rebuilds give the same result.
- [ ] `houstonMentions(names)` counts how many Houston-related Wikipedia articles mention each name:
  - corpus = articles in the main Houston categories (Geography, History, Culture, Transportation, Education, Economy, Sports, Buildings, Neighborhoods), one subcategory level deep, excluding People from Houston
  - a match glued to another capitalized word does not count ("Memorial" inside "Memorial Park")
  - an answer's own article does not count
- [ ] The corpus is cached compressed and is git-ignored
- [ ] Tests with a small fixture corpus check the glued-word rule and the own-article rule
- [ ] Typecheck passes
- [ ] Tests pass

### US-009: Prompt build runner and review file
**Description:** As a content editor, I want one command that builds a prompt's answer file and a readable review so that I can check every answer before it goes live.

**Acceptance Criteria:**
- [ ] `npm run build:prompt <id>` runs `pipeline/prompts/<id>.ts`, which returns raw answers, near misses and signal weights
- [ ] The runner applies `data/prompts/<id>/overrides.json` (exclusions with reasons, forced articles, extra aliases, dropped aliases, near misses, traps, gem, point fixes), then the rarity engine
- [ ] Writes `data/prompts/<id>/answers.json` (validated against `PromptFile`) and `data/prompts/<id>/REVIEW.md` (tables grouped by tier with rank, signals, predicted share, aliases and notes; then exclusions)
- [ ] The build fails with a clear message if validation fails
- [ ] Tests: a fake prompt module builds end to end
- [ ] Typecheck passes
- [ ] Tests pass

### US-010: Prompt admission check
**Description:** As a content editor, I want every prompt tested against the data standard so that we never ship a prompt whose answers or rarity we can't defend.

**Acceptance Criteria:**
- [ ] `npm run check:prompt <id>` (also run automatically at the end of `build:prompt`) checks the built prompt file against section 5:
  - `source` has name, url, authority and retrieved date; `rule` is a non-empty sentence
  - at least one signal covers ≥ 90% of answers
  - every pair of signals has Spearman rank correlation ≥ 0.4 (computed on answers that have both)
  - hand-set tiers: exactly one gem, at most 3 traps, point fixes on at most 5% of answers, each with a reason
- [ ] Results are written into the prompt file's `admission` field and a "Data standard" table at the top of REVIEW.md (pass/fail per check, with the numbers)
- [ ] Fails with a clear message naming the check that failed; thresholds live in one config object
- [ ] `spotTest` (date, number of testers, missing answers found) is read from overrides; when absent the check reports "spot test pending" as a warning, and `--launch` turns that warning into a failure
- [ ] Tests: a passing fixture, and one failing fixture per check
- [ ] Typecheck passes
- [ ] Tests pass

### US-011: Prompt 1, Houston neighborhoods
**Description:** As a player, I want a complete list of Houston neighborhoods so that any real neighborhood counts.

**Acceptance Criteria:**
- [ ] Sources: the 88 super neighborhoods table and the A–Z list on "List of neighborhoods in Houston", Category:Neighborhoods in Houston, Category:Gated communities in Houston. `source.authority` names the City of Houston Planning & Development Department's super neighborhood list.
- [ ] Rule: "a neighborhood inside Houston city limits on one of those lists"
- [ ] Rules:
  - "A/B" rows become separate answers
  - "Greater X" and "X Area" become X, with the long form kept as an alias
  - links that redirect to a differently named page mean the place has no article of its own
  - duplicates are merged by article, then by name
  - redirect aliases are kept only if they share a distinctive word with the name
- [ ] Exclusions with reasons: separate cities, unincorporated areas, management districts, compass regions, overview articles
- [ ] Near misses include separate cities (Bellaire, West University Place, Pasadena, Sugar Land, Katy, Pearland and others), the Memorial Villages, and unincorporated areas (The Woodlands, Spring, Cypress, Atascocita, Aldine and others)
- [ ] Signals: Houston mentions (weight 0.6), page views (weight 0.4)
- [ ] Builds at least 250 answers. Montrose, River Oaks, the Heights, Third Ward and Downtown are tourist tier. "The Heights", "EaDo", "Galleria" and "3rd Ward" are accepted as aliases.
- [ ] Traps and gem are left as proposals marked `"proposed": true` in overrides, for human confirmation
- [ ] Passes `check:prompt` (spot test may be pending)
- [ ] Typecheck passes
- [ ] Tests pass

### US-012: Prompt 2, Houston-area high schools (data)
**Description:** As a developer, I want a complete list of high schools in the Houston metro so that any real school counts.

**Acceptance Criteria:**
- [ ] `pipeline/sources/nces.ts` downloads the NCES Common Core of Data public school file and the Private School Survey file (cached in `raw/`), and keeps schools that serve grade 12 in the 9 metro counties: Harris, Fort Bend, Montgomery, Brazoria, Galveston, Liberty, Waller, Chambers, Austin
- [ ] Each answer records district (or "private"), city and enrollment
- [ ] Closed schools, and alternative or online-only campuses with no physical school, are excluded with reasons
- [ ] Tests with a small fixture file check the county and grade-12 filters
- [ ] Typecheck passes
- [ ] Tests pass

### US-013: Prompt 2, Houston-area high schools (prompt)
**Description:** As a player, I want "Lamar", "Lamar High" and "Lamar HS" all accepted and shared names resolved sensibly.

**Acceptance Criteria:**
- [ ] `pipeline/prompts/high-schools.ts` builds on US-012 with strip words "high school", "high", "hs", "senior high", "secondary", and `ambiguity: most-familiar`
- [ ] Wikipedia redirects add aliases (e.g. "St. John's" for St. John's School, "Kinkaid")
- [ ] The judge result for a shared name includes the district so the reveal can say which school was counted
- [ ] Near misses: Houston-area colleges and universities (Rice, University of Houston, Texas Southern, HCC, Lone Star College) with the reason "a college, not a high school"
- [ ] Signals: enrollment 0.3, Houston mentions 0.4, page views 0.3
- [ ] Bellaire, Lamar, Carnegie Vanguard, St. John's, Kinkaid, Strake Jesuit and Katy High are in the list; REVIEW.md written; traps and gem left as proposals
- [ ] Runs `check:prompt`. If the signals-agree check fails (enrollment measures size, not fame), try dropping enrollment or changing weights; if it still fails, record the result in progress.txt and leave the prompt unscheduled for a human to decide
- [ ] Typecheck passes
- [ ] Tests pass

### US-014: Prompt 3, Houston skyscrapers
**Description:** As a player, I want every tall Houston building accepted, by its current or former name.

**Acceptance Criteria:**
- [ ] `pipeline/prompts/skyscrapers.ts` reads the main ranked table of "List of tallest buildings in Houston" (wikitext, cached), one answer per completed building, recording height in feet
- [ ] Aliases: former names listed in the table or article (e.g. "Transco Tower" for Williams Tower, "Texas Commerce Tower" for JPMorgan Chase Tower), plus Wikipedia redirects that share a distinctive word
- [ ] Strip words "tower", "building", "plaza" are not stripped (they distinguish buildings); "the" and "houston" are
- [ ] Near misses: buildings under construction or demolished, stadiums (Astrodome, NRG Stadium, Minute Maid Park / Daikin Park): "a stadium, not a skyscraper"
- [ ] Signals: height 0.4, page views 0.3, Houston mentions 0.3
- [ ] Williams Tower, JPMorgan Chase Tower, Wells Fargo Plaza and Bank of America Center are in the list; REVIEW.md written; traps and gem left as proposals
- [ ] Passes `check:prompt` (spot test may be pending)
- [ ] Typecheck passes
- [ ] Tests pass (with a saved fixture table, no network)

### US-015: Prompt 4, Houston parks
**Description:** As a player, I want every city park accepted, from Memorial Park to the pocket park down the street.

**Acceptance Criteria:**
- [ ] `pipeline/sources/hpard.ts` reads the HPARD Park Inventory PDF (houstontx.gov parks site, cached in `raw/` with its date) and extracts park name and total acres; if the PDF can't be parsed reliably, it reads the HPARD "Park Sites" pages instead and records which was used
- [ ] One answer per park; "Park" is a strip word; aliases from Wikipedia redirects
- [ ] Near misses: well-known non-city parks with their owner (Terry Hershey Park and Bear Creek Pioneers Park: Harris County; Brazos Bend: a state park)
- [ ] `extra` in overrides for a famous city-owned park missing from the inventory, each with a source note
- [ ] Signals: acreage 0.3, page views 0.35, Houston mentions 0.35
- [ ] Memorial Park, Hermann Park, Buffalo Bayou Park and Discovery Green are in the list (via `extra` if needed); REVIEW.md written; traps and gem left as proposals
- [ ] `credits` includes the City of Houston Parks and Recreation Department
- [ ] Passes `check:prompt` (spot test may be pending)
- [ ] Typecheck passes
- [ ] Tests pass (with a small fixture, no network)

### US-016: Prompt 5, Astros and Colt .45s players
**Description:** As a player, I want every player who ever played for Houston accepted.

**Acceptance Criteria:**
- [ ] `pipeline/sources/baseball-databank.ts` downloads the Chadwick Baseball Bureau Baseball Databank (People and Appearances tables, cached in `raw/` with its version) and keeps every player with at least one appearance for team HOU (1962–present), with games played for Houston
- [ ] Category:Houston Astros players adds players from seasons newer than the Databank release
- [ ] Display names drop Wikipedia disambiguators ("Chris Young (pitcher)" → "Chris Young"); `people: true`; nicknames from Wikipedia redirects
- [ ] Signals: games played for Houston 0.5, page views 0.5
- [ ] Jose Altuve, Jeff Bagwell, Craig Biggio, Nolan Ryan and Justin Verlander are tourist tier; REVIEW.md written; traps and gem left as proposals
- [ ] `credits` includes the Chadwick Baseball Bureau with its license
- [ ] Passes `check:prompt` (spot test may be pending)
- [ ] Typecheck passes
- [ ] Tests pass (with a small fixture, no network)

### US-017: Weekly schedule
**Description:** As a player, I want the same 5 prompts as everyone this week so that we can compare scores.

**Acceptance Criteria:**
- [ ] `data/schedule.json` lists weeks: `{ weekId: "2027-W01", promptIds: [5 ids] }`
- [ ] `currentWeek(now)` in `src/shared/week.ts` returns the week id, start time and reset time, using Monday 00:00 America/Chicago (handles daylight-saving changes)
- [ ] When the current week has no entry, the most recent scheduled week is used, so the game never breaks
- [ ] `npm run check:schedule` fails if a week doesn't have exactly 5 prompts, a prompt file is missing or invalid, or a prompt fails `check:prompt` (spot test pending is only a warning unless `--launch` is passed)
- [ ] Week 1 uses the five launch prompts
- [ ] Tests cover week boundaries, daylight-saving weekends and the fallback
- [ ] Typecheck passes
- [ ] Tests pass

### Phase 2: Backend (Cloudflare Worker)

### US-018: Worker skeleton
**Description:** As a developer, I want the backend and the static site served together so that there is one thing to run and deploy.

**Acceptance Criteria:**
- [ ] `src/worker/index.ts` is a Hono app on Cloudflare Workers that serves the built frontend as static assets and answers `GET /api/health` with `{ ok: true }`
- [ ] `wrangler.toml` configured; `npm run dev` runs the frontend and the Worker locally
- [ ] Prompt answer files are bundled into the Worker, not served as public static files
- [ ] Test (Vitest with the Workers pool, or the app's `fetch` called directly) checks `/api/health`
- [ ] Typecheck passes
- [ ] Tests pass

### US-019: GET /api/week
**Description:** As a player, I want to load this week's prompts without seeing their answers.

**Acceptance Criteria:**
- [ ] Returns `{ weekId, weekNumber, resetsAt, prompts: [{ id, text, category }] }`
- [ ] The response contains no answers, aliases or near misses (test checks this)
- [ ] `weekNumber` counts from week 1 = the first week in the schedule
- [ ] Typecheck passes
- [ ] Tests pass

### US-020: POST /api/judge
**Description:** As a player, I want each answer checked by the server so that the game stays fair.

**Acceptance Criteria:**
- [ ] Body `{ weekId, promptId, text }`; rejects a prompt that isn't in that week (400)
- [ ] Returns the `judge` outcome. For `exact` or `alias`: answer name, tier, points, fact. For `typo`: the suggested name only (no points until confirmed). For `near-miss`: the reason.
- [ ] Body `{ ..., confirm: "<suggested name>" }` accepts a confirmed typo
- [ ] A `none` outcome returns `{ outcome: "unrecognized" }` and records the normalized text in the `unmatched` table (US-021), without the player id
- [ ] The response never includes signals, familiarity, predicted share or notes (the evidence stays on the server; test checks this)
- [ ] Text is capped at 80 characters
- [ ] Tests cover each outcome and a bad prompt id
- [ ] Typecheck passes
- [ ] Tests pass

### US-021: Database schema
**Description:** As a developer, I want tables for runs so that player stats can be computed.

**Acceptance Criteria:**
- [ ] D1 migration creates:
  - `players(id TEXT PRIMARY KEY, created_at)`
  - `runs(id, player_id, week_id, official INTEGER, score, created_at)`
  - `picks(run_id, prompt_id, answer_id NULL, points, outcome)`
  - `unmatched(week_id, prompt_id, text, count, first_seen, last_seen)` with primary key `(week_id, prompt_id, text)`; a repeat submission increments `count`
  - indexes on `(week_id, official)` and `(prompt_id, answer_id)`
- [ ] Player ids are random UUIDs created by the browser; no names, emails or IP addresses are stored
- [ ] The migration runs locally with `wrangler d1 migrations apply --local`
- [ ] Typecheck passes
- [ ] Tests pass

### US-022: POST /api/runs
**Description:** As a player, I want my finished run saved so that I can see how I compare.

**Acceptance Criteria:**
- [ ] Body `{ playerId, weekId, picks: [{ promptId, text, confirm? }] }` with exactly 5 picks in schedule order
- [ ] The server re-judges each pick and computes the score itself; points sent by the browser are ignored
- [ ] The first run per player per week is stored with `official = 1`, later ones with `official = 0`
- [ ] Returns `{ runId, official, score, zone }`
- [ ] Tests: score recomputed, second run not official, wrong number of picks rejected
- [ ] Typecheck passes
- [ ] Tests pass

### US-023: GET /api/stats
**Description:** As a player, I want to see how my run compares and how common each answer was.

**Acceptance Criteria:**
- [ ] `GET /api/stats?weekId=&score=` returns `{ players, percentile }` from official runs that week
- [ ] `GET /api/stats/answers?weekId=` returns, per prompt, the share of official runs that gave each answer, plus the share that missed
- [ ] With fewer than 20 official runs, returns `{ enoughData: false }` instead of numbers
- [ ] Tests with seeded runs check percentiles and shares
- [ ] Typecheck passes
- [ ] Tests pass

### US-024: Basic abuse limits
**Description:** As the operator, I want simple limits so that one person can't flood the API.

**Acceptance Criteria:**
- [ ] Judge: at most 60 requests per minute per player id. Runs: at most 20 per hour per player id. Over the limit returns 429.
- [ ] Bodies over 4 KB rejected (413)
- [ ] Tests for both limits
- [ ] Typecheck passes
- [ ] Tests pass

### Phase 3: Frontend

### US-025: App shell, theme and start screen
**Description:** As a player, I want a clear start screen so that I know what this week's game is.

**Acceptance Criteria:**
- [ ] Astros palette: navy #002d62, orange #eb6e1f, light orange #f4911e, gold #fdb827, red #c9422a; a tequila-sunrise stripe motif
- [ ] Start screen: logo "HOUSTILLION", tagline, "Week N", countdown to the next reset, Play button, How to Play button
- [ ] If this week's official run is finished, it also shows "See your results"
- [ ] Mobile first: usable at 360 px wide; no horizontal scrolling
- [ ] Footer: "Independent fan project. Not affiliated with Krillion, Newyorkcillion, the Houston Astros or MLB." plus a Credits link listing each prompt's `credits`
- [ ] Typecheck passes
- [ ] Verify in browser using dev-browser skill

### US-026: Round screen
**Description:** As a player, I want to answer each prompt against a timer.

**Acceptance Criteria:**
- [ ] Shows round progress (1 of 5), the prompt, a 25-second timer bar (turns red under 6 seconds), the input and the Submit and Pass buttons
- [ ] Submit calls `/api/judge`. A near miss shows its reason; an unrecognized answer shows "We don't have that one. We've logged it for review." Both keep the round open. Accepted ends the round.
- [ ] While a judge request is pending, Submit is disabled; the round can still time out
- [ ] Time out or Pass ends the round with 0
- [ ] The input is focused at the start of each round; Enter submits
- [ ] Typecheck passes
- [ ] Verify in browser using dev-browser skill

### US-027: "Did you mean?" flow
**Description:** As a player, I want to confirm a typo correction so that I'm not given an answer I didn't mean.

**Acceptance Criteria:**
- [ ] A `typo` outcome shows "Did you mean <name>?" with Yes and No buttons
- [ ] Yes sends the confirmation and locks in the answer; No clears the prompt and returns focus to the input
- [ ] The timer keeps running throughout
- [ ] Typecheck passes
- [ ] Verify in browser using dev-browser skill

### US-028: Round reveal
**Description:** As a player, I want to see how rare my answer was right after I give it.

**Acceptance Criteria:**
- [ ] Shows the tier emoji, tier name, points and blurb
- [ ] Shows the answer name; for an alias or typo also what was typed ("Galleria → Uptown")
- [ ] Shows the answer's fact line if it has one
- [ ] The background darkens as total depth increases
- [ ] A Next button (or "See results" after round 5)
- [ ] Typecheck passes
- [ ] Verify in browser using dev-browser skill

### US-029: Results screen with stats
**Description:** As a player, I want a results screen so that I can see my dive and compare it.

**Acceptance Criteria:**
- [ ] On finishing, the run is posted to `/api/runs`
- [ ] Shows the total score, depth zone, emoji row, and each prompt with the answer given and its points
- [ ] Shows "top X%" and, per prompt, "N% of players said this" from `/api/stats`, or "Stats appear once more people have played" when there isn't enough data
- [ ] Per prompt: the gem (and whether the player found it) and 3 random native-tier answers ("deep cuts you could have said")
- [ ] Marks a replay as "Practice run, not counted"
- [ ] Typecheck passes
- [ ] Verify in browser using dev-browser skill

### US-030: Share
**Description:** As a player, I want to share my result so that friends play too.

**Acceptance Criteria:**
- [ ] Share text: `Houstillion Week N`, `<score> pts · <zone>` (plus `top X%` when available), the emoji row, the site URL
- [ ] Uses the system share sheet when available, otherwise copies to the clipboard and shows "Copied"
- [ ] Share text contains no answers (no spoilers)
- [ ] Typecheck passes
- [ ] Verify in browser using dev-browser skill

### US-031: Local persistence
**Description:** As a player, I want the game to remember me on this device so that my official run and results survive a refresh.

**Acceptance Criteria:**
- [ ] On first visit, creates a random player id in localStorage
- [ ] Saves this week's official run result; the start screen offers "See your results"
- [ ] Refreshing during a run starts the current round again with a fresh timer; answers already locked in are kept
- [ ] Old weeks' saved results are removed when a new week starts
- [ ] Typecheck passes
- [ ] Verify in browser using dev-browser skill

### US-032: How to Play
**Description:** As a new player, I want the rules explained briefly.

**Acceptance Criteria:**
- [ ] Modal with: 5 prompts a week, the same for everyone; 25 seconds to name one thing; rarer answers go deeper; new prompts every Monday at midnight Houston time; replays are practice
- [ ] Explains rarity in one sentence: "An answer's rank comes from how often it turns up in what people read and write about Houston, not from what other players type."
- [ ] Shows the tier table with emojis
- [ ] Closes with Escape, the X button, or a click outside; focus returns to the button that opened it
- [ ] Typecheck passes
- [ ] Verify in browser using dev-browser skill

### Phase 4: Operations

### US-033: Continuous integration
**Description:** As a developer, I want checks on every push so that broken code doesn't pile up.

**Acceptance Criteria:**
- [ ] `.github/workflows/ci.yml` runs `npm ci`, `npm run typecheck`, `npm test` and `npm run check:schedule` on pushes and pull requests
- [ ] No deploy step and no secrets in this workflow
- [ ] Typecheck passes
- [ ] Tests pass

### US-034: Unmatched-answer review
**Description:** As a content editor, I want a weekly list of what players typed that we didn't recognize so that real missing answers get added.

**Acceptance Criteria:**
- [ ] `npm run review:unmatched -- --week <id>` reads the `unmatched` table (local D1 by default, `--remote` for production) and writes `data/review/<weekId>.md`: per prompt, texts sorted by count, each with the closest answer or near miss and its edit distance
- [ ] Texts that look like real answers are added by the editor to that prompt's `overrides.json` (`extra` or `aliases`), never automatically
- [ ] Tests with seeded rows
- [ ] Typecheck passes
- [ ] Tests pass

### US-035: Deploy and weekly-content docs
**Description:** As the operator, I want written steps so that I can deploy and add next week's prompts without help.

**Acceptance Criteria:**
- [ ] `docs/DEPLOY.md`: create the Cloudflare account and D1 database, set ids in `wrangler.toml`, run migrations, `wrangler deploy`, optional custom domain. Steps are written for the human to run; nothing is deployed by the agent.
- [ ] `docs/WEEKLY.md`: how to pick a prompt that meets the data standard (section 5), how to run `npm run build:prompt` and `check:prompt`, how to review REVIEW.md, run the spot test, confirm traps and the gem, add the week to `schedule.json`, run `npm run check:schedule -- --launch`, and review last week's unmatched answers
- [ ] Typecheck passes
- [ ] Tests pass

## 8. Functional Requirements

- FR-1: The game must show the same 5 prompts to every player during a week, changing at Monday 00:00 America/Chicago.
- FR-2: Answer lists, aliases and near misses must never be sent to the browser; only the judge result for the player's own input.
- FR-3: Each round must last 25 seconds and end on an accepted answer, a pass or a time-out.
- FR-4: A near miss or an answer not on the list must not end the round.
- FR-5: A possible typo must be confirmed by the player before it counts.
- FR-6: Tiers must be computed from signals by the shared rarity engine, except traps, the gem and point fixes, which come from `overrides.json` with a written reason.
- FR-7: Every prompt must have exactly one gem.
- FR-8: Scores must be computed on the server from the player's answers.
- FR-9: Only a player's first completed run each week counts in stats.
- FR-10: Stats must not be shown until at least 20 official runs exist for that week.
- FR-11: No personal data is collected: no accounts, names, emails or stored IP addresses.
- FR-12: Every hand decision about answer data (exclusion, alias, trap, gem, point fix) must be recorded in `overrides.json` with a reason.
- FR-13: Data sources that require attribution must be credited on the site.
- FR-14: A prompt must pass the admission check (section 5) before it can be scheduled.
- FR-15: An answer the game doesn't recognize must never be called wrong; it is logged anonymously for review.
- FR-16: Every tier must be explainable from evidence stored with the answer (signals, predicted share, or a written reason for a hand-set tier). Evidence is server-only and is not shown to players.

## 9. Non-Goals (v1)

- No daily prompts and no Unlimited mode (they need a larger pool of prompts; consider once there are 20+).
- No accounts, logins, leaderboards with names, or friends.
- No "this should count" report button (unrecognized answers are logged automatically instead).
- No points given back later for logged answers that turn out to be real (see Later).
- No player-facing evidence (why an answer got its tier); it stays in the server data and REVIEW.md.
- No timer-off setting, sound or animations beyond the depth effect.
- No pixel-art scenery like Newyorkcillion's.
- No ads or payments.
- No native app.
- Not reusing code from the prototype on the `neighborhood-dive` branch. Its hand decisions about neighborhood data (exclusions and their reasons, near misses) may be consulted as content.

## 10. Design Considerations

- Keep the Astros look: navy background, orange accents, sunrise stripes.
- Big readable prompt text; the input stays visible above a phone keyboard.
- Tier colors should match the share emojis so the results row reads at a glance.
- Copy is short and a little playful, like Newyorkcillion's ("You probably think there's 3 boroughs.").

## 11. Technical Considerations

- **Stack:** TypeScript everywhere. Vite builds the frontend (plain TypeScript or Preact, the developer's choice in US-001, kept small). Hono on a Cloudflare Worker serves the site and the API. Cloudflare D1 (SQLite) stores runs. Vitest runs the tests.
- **Why Cloudflare:** one deploy for the site and API, a free tier that covers a small game, and D1 needs no separate database server. Accounts and deploys are done by the human (US-035).
- **Answer files** are generated by the pipeline, committed in `data/prompts/<id>/answers.json`, and imported into the Worker at build time.
- **Secrets:** if a future source needs credentials, they live only in a git-ignored `.env`. The deployed Worker needs no third-party credentials.
- **Wikipedia etiquette:** descriptive User-Agent, caching, at most one request per second, backoff on 429.
- **Timezone:** week boundaries use America/Chicago, including daylight-saving changes.
- **Ralph:** stories run in order on the branch `ralph/houstillion-v2`. The repo has no TypeScript until US-001, so US-001 creates the `typecheck` script.

## 12. Success Metrics

- Players finish a week's run in under 3 minutes.
- In playtests with 5 Houstonians, no well-known answer is wrongly rejected.
- Fewer than 1 in 20 answers players type are fair answers missing from the list (measured from the unmatched log).
- Every scheduled prompt passes the admission check, including the spot test.
- The tier of the 10 most-given answers per prompt feels right to a Houstonian (tourist or commuter).
- Adding a week of prompts takes under 2 hours following `docs/WEEKLY.md`.

## 13. Later (bookmarked, not in v1)

### Points back for answers that turn out to be real

When the weekly review adds a logged answer to a prompt, players who typed it that week could get its points added to their official run. The server already re-judges runs from the typed text, so this means storing each run's unrecognized texts and re-scoring when the week closes. Nice to have; not in v1.

### Checking rarity against real players

Once a prompt has about 200 official runs, compare each answer's predicted share with the share of players who actually gave it. Tiers stay data-based (as in Newyorkcillion); the comparison is a health check. A prompt where the two disagree badly gets a better signal in future weeks.

### Parked prompts (failed the data standard)

- **Coffee shops:** no closed official list (shops open and close, and Overture Maps missed some well-known shops), and no popularity number we are allowed to store (Google, Yelp and Foursquare review counts can't be cached). Rarity would lean on a manual familiarity score. Could return if an open, storable popularity source appears, or with Reddit mentions (below) plus a much stronger list.
- **Rappers from Houston:** "from Houston" has no clear yes/no rule (born here, raised here, metro area, career based here), and the list is an open Wikipedia category.

### Reddit mentions as a popularity signal

Deferred on 2026-12-23: not needed for the MVP. When picked up, it could revive the parked coffee-shop prompt or add a signal to others (e.g. high schools):

- `pipeline/sources/reddit.ts` counts r/houston posts and comments that mention each shop, using the Reddit Data API with OAuth:
  - credentials come from `REDDIT_CLIENT_ID` and `REDDIT_CLIENT_SECRET` environment variables (in `.env`, which is git-ignored); they are never committed or logged
  - one search per shop name and per distinctive alias, quoted, restricted to r/houston, all time; respects Reddit's rate limit (at most 60 requests a minute) and sends a descriptive User-Agent
  - stores only the count, the query and the date per shop (no post text, usernames or links) in `raw/reddit_counts.json`
  - with no credentials, the build reuses the cached counts, or fails with a message explaining how to set them up
  - tests use fixture responses, no network

- It would have to pass the data standard like any signal (coverage and agreement checks).
- Needs: the project owner creates a Reddit "script" app (reddit.com/prefs/apps) and puts the keys in `.env`. If the game later runs ads, Reddit's commercial terms need checking.

## 14. Open Questions

1. Tier names, emojis and zone names (placeholders above), and whether the gem should be called "Houstillion" or "One in 7 Million".
2. Traps and gem for each prompt: proposed by the pipeline stories, confirmed by a Houstonian before launch.
3. Week 1 is now neighborhoods, high schools, skyscrapers, parks and Astros. Which backlog prompts make week 2?
4. High schools: is the 9-county metro the right area, or Harris County only? And if enrollment fails the signals-agree check, is page views plus mentions enough?
5. Are the admission thresholds right (90% coverage, 0.4 correlation, at most 3 traps)? Adjust after the first builds.
6. Who are the spot testers, and is 3 people × 5 answers enough?
7. Domain name, and whether the old GitHub Pages site should redirect to the new one.
8. Should replays be limited, or practice runs hidden from the start screen?
