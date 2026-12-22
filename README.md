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

Modeled on Newyorkcillion, plus what the Krillion developer has said about curation: rarity is how often a name turns up in what people read and write, then a manual pass.

1. **Signals.** For each place: how many Houston-related Wikipedia articles mention it (about 5,000 articles from Houston's geography, history, culture, transportation, education and other categories), and median daily page views of its own article over 60 days, if it has one.
2. **Familiarity.** The signals are combined as weighted percentiles (mentions 0.6, page views 0.4).
3. **Predicted share.** The familiarity ranking becomes an estimated share of players who would say each answer (Zipf curve, alpha 1.15), and the share sets the tier.
4. **Manual pass.** "Too Clever" traps and the single gem are picked by hand, and a few points are fixed by hand. Every one has a reason in `overrides.json`.

| Points | Tier | Meaning |
|---|---|---|
| 10 | Tourist 🤠 | the obvious answer (predicted share ≥ 2%) |
| 15 | Too Clever 📦 | the go-to "obscure" pick that isn't (hand-picked) |
| 30 | Commuter 🚗 | solid, past the obvious (≥ 0.5%) |
| 60 | Local 🌮 | niche but known (≥ 0.15%) |
| 85 | Native 🛶 | a deep cut |
| 100 | Houstillion 🚀 | one hand-picked gem: not the rarest, the most satisfying to land on |
| 0 | Out-of-Towner 🧳 | not on the list, pass, or time out |

Depth zones for a five-answer dive: Skyline, Street Level, The Tunnels, The Bayou, The Deep.

Near misses such as Bellaire or The Woodlands are explained ("its own city") and you get to try again. Small typos get a "Did you mean…?".

## The answer list

`data/neighborhoods/neighborhoods.json` is built by `scripts/build_neighborhoods.py` (Python standard library only) from:

- the 88 super neighborhoods and the A–Z list on Wikipedia's *List of neighborhoods in Houston*,
- Category:Neighborhoods in Houston and Category:Gated communities in Houston,
- redirects to each article (as accepted nicknames, filtered),
- a Houston corpus of Wikipedia article text, used only for mention counts (cached as `raw/houston_corpus.json.gz`, not committed; about 11 MB),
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
