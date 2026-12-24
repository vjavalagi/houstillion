# Houstillion

Spec: `tasks/prd-houstillion-v2.md`. Before committing, run `npm run typecheck` and `npm test`.

- The frontend is plain TypeScript with no UI framework. Vite's root is `src/web`, so `vite.config.ts` paths are relative to that folder. Tests use the separate `vitest.config.ts`.
- Tests sit next to the code as `*.test.ts` in `src/` or `pipeline/`, and never use the network.
- One `tsconfig.json` covers browser, Worker and Node code, with DOM and Node types global. In the Worker, import Cloudflare types explicitly (`import type { D1Database } from "@cloudflare/workers-types"`); making them global conflicts with the DOM types. `src/shared/` must not use Node or DOM APIs, and the type checker won't catch it.
- Never import answer data (`data/prompts/`) from `src/web/`: answers must not reach the browser.
