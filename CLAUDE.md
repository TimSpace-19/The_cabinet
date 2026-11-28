# Cabinet — notes for Claude

README.md: how to run. docs/DESIGN.md: the rules. docs/PLAN-V1.md: milestones for version 1.

## Way of working

- Build milestone by milestone from PLAN-V1.md; at the end of each, run `pnpm typecheck`,
  check the game in the browser, give a short summary and wait for the user's OK.
- Commit only when the user says so. The user pushes with GitHub Desktop (a second GitHub
  account); never handle tokens.
- The game name is not final ("Cabinet" is a working title): keep it in few places.

## Art rules

- Everything is drawn at 640×360 and scaled up by whole numbers (`src/main.ts`).
- Only colours from `src/art/palette.ts`. All sprites go through `src/art/painter.ts`,
  so any texture key can later be replaced by a hand-drawn PNG.
- No real people, brands or countries in content; the nation's name is chosen in the lobby.

## Commands

- `pnpm dev`: the client at http://localhost:5173 (`.claude/launch.json` has it as "client").
- `pnpm typecheck`, `pnpm build`.
