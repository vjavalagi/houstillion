# Ralph

Autonomous agent loop from https://github.com/snarktank/ralph (MIT, see LICENSE; copied at commit 6c53cb0).
Each iteration starts a fresh Claude Code instance, picks the highest-priority story in `prd.json` with
`passes: false`, implements it, runs `npm test`, commits, and logs what it learned to `progress.txt`.

Local changes: the default tool is `claude` (Amp is not installed), and `CLAUDE.md` has a "Houstillion Specifics" section.

## Workflow

1. Write a PRD: ask Claude to "create a prd for …" (skill in `.claude/skills/prd`). It saves to `tasks/prd-<name>.md`.
2. Convert it: "convert tasks/prd-<name>.md to prd.json" (skill in `.claude/skills/ralph`). Saves `scripts/ralph/prd.json`.
3. Run the loop from the repo root:

   ```sh
   ./scripts/ralph/ralph.sh 10        # up to 10 iterations
   ```

**Warning:** the loop runs `claude --dangerously-skip-permissions`, so each iteration can run any command and edit
any file without asking. Run it only on a branch you can throw away, and review the commits before merging.

Check progress with `jq '.userStories[] | {id, title, passes}' scripts/ralph/prd.json` and `cat scripts/ralph/progress.txt`.
