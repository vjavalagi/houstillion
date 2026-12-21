# Houstillion

A daily Houston trivia game. You get seven prompts with 25 seconds each, like "Name a Houston bayou" or "Name a Houston Astro". Any correct answer counts, but the rarer the answer, the deeper you dive.

Independent fan project, inspired by the rare-answer format of games like Krillion. Not affiliated with Krillion, the Houston Astros or MLB.

**Play it:** https://vjavalagi.github.io/houstillion/

## Play

Open `index.html` in a browser. There is no build step and nothing to install.

To serve it locally (needed for the share link to include a URL):

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

It is a static site, so it deploys as-is to GitHub Pages, Netlify or Vercel.

## Modes

- **Daily dive**: the same 7 prompts for everyone, picked from the date in Houston time (America/Chicago). One attempt per day, saved in the browser.
- **Unlimited**: 7 random prompts, as many rounds as you want.
- The timer can be turned off on the start screen.

## Scoring

| Points | Tier | Share emoji |
|---|---|---|
| 100 | Houstillion | 🚀 |
| 85 | Deep Bayou | 🟧 |
| 60 | Feeder Road | 🟨 |
| 30 | Inside the Loop | 🟦 |
| 10 | Rush Hour | ⬜ |
| 0 | Dry Land (wrong, pass or time out) | ⬛ |

Each point is one foot of depth, so the maximum is 700 ft. Ranks: Tourist (0+), Transplant (150+), Local (300+), Born & Raised (450+), Houstillionaire (600+).

## Adding or editing prompts

Everything lives in `js/prompts.js`. Each answer is written as `"Canonical Name|alias|alias"` under its point tier. Matching ignores case, accents, punctuation and a leading "the", and forgives small typos. Set `people: true` to accept unique last names, and use `strip` for filler words like "bayou" or "park".

After editing, run the checks:

```sh
node tests/match.test.js
```

## About the rarity tiers

The tiers are hand-estimated for now. A good next step is to rank answers by real data, for example Wikipedia page views over the last 60 days: the most-viewed answers get 10, the least-viewed get 100. Even better, once the game has players, rank by how often people actually give each answer.
