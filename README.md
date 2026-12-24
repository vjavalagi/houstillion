# Houstillion

A weekly Houston trivia game. Everyone gets the same 5 prompts, like "Name a Houston neighborhood", with 25 seconds each. Any correct answer counts, but the rarer the answer, the more it scores and the deeper you dive. New prompts arrive every Monday at midnight Houston time.

This is v2, a full rebuild that is still in progress. The spec is in [`tasks/prd-houstillion-v2.md`](tasks/prd-houstillion-v2.md).

Independent fan project, inspired by the rare-answer format of games like Newyorkcillion and Krillion. Not affiliated with either of them, the Houston Astros or MLB.

## Setup

Needs Node 22 or later.

```sh
npm install
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs the site locally and prints its URL |
| `npm run build` | Builds the site into `dist/web/` |
| `npm run typecheck` | Checks the TypeScript types |
| `npm test` | Runs the tests |
| `npm run build:prompt <id>` | Builds one prompt's answer file (not implemented yet) |

## Layout

| Folder | Contents |
|---|---|
| `src/shared/` | Code used by both the frontend and the backend |
| `src/worker/` | Backend: a Hono app for Cloudflare Workers |
| `src/web/` | Frontend: plain TypeScript, built with Vite |
| `pipeline/` | Scripts that build the answer data |
| `data/` | Generated answer files and the weekly schedule |
