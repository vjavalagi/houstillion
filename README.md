# Houstillion

**Neighborhood Dive:** name a Houston neighborhood, five times, no repeats. Any real neighborhood counts, but the less known it is, the deeper you dive.

Independent fan project, inspired by the rare-answer format of games like Krillion. Not affiliated with Krillion, the Houston Astros or MLB.

**Play it:** https://vjavalagi.github.io/houstillion/

## Run locally

The game loads its answer list with `fetch`, so serve the folder rather than opening the file:

```sh
python3 -m http.server 8000   # then open http://localhost:8000
npm test                      # matcher + data checks (Node 18+, no dependencies)
```

## How rarity works

Same idea as the NYC Krillion on doomscrillion.app: each answer is ranked by English Wikipedia page views over 60 days (median daily views).

| Points | Tier | Who gets it |
|---|---|---|
| 10 | Rush Hour ⬜ | top 8% by views |
| 30 | Inside the Loop 🟦 | next 12% |
| 60 | Feeder Road 🟨 | next 30% |
| 85 | Deep Bayou 🟧 | next 35%, plus places with no Wikipedia article of their own |
| 100 | Houstillion 🚀 | bottom 15% |
| 0 | Dry Land ⬛ | not on the list, pass, or time out |

Near misses such as Bellaire or The Woodlands are explained ("its own city") and you get to try again. Small typos get a "Did you mean…?".

## The answer list

`data/neighborhoods/neighborhoods.json` is built by `scripts/build_neighborhoods.py` (Python standard library only) from:

- the 88 super neighborhoods and the A–Z list on Wikipedia's *List of neighborhoods in Houston*,
- Category:Neighborhoods in Houston and Category:Gated communities in Houston,
- redirects to each article (as accepted nicknames, filtered),
- hand decisions in `data/neighborhoods/overrides.json`: exclusions, article fixes, aliases, near misses and point fixes, each with a reason.

`REVIEW.md` next to it is the same list as readable tables. API responses are cached in `raw/`, so rebuilds are repeatable; `--refresh` fetches new page views.

## Layout

```
index.html, styles.css
js/main.js     game flow and screens
js/match.js    normalization, aliases, typo tolerance, near misses
js/store.js    collection and settings in localStorage (nothing leaves the browser)
scripts/       data build
data/          answer lists
docs/PLAN.md   roadmap
```

The original 20-prompt daily MVP is kept at the git tag `v0.1.0-mvp`.
