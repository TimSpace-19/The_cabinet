# Cabinet — notes for Claude

Start with docs/STATUS.md (where we are, decisions, next step). In the first session after a
handoff, also read docs/HANDOFF.md in full (everything from earlier sessions: the user, every
decision and why, the code map, the milestone-3 spec). README.md: how to run.
docs/DESIGN.md: the rules. docs/PLAN-V1.md: milestones for version 1.

## Way of talking with the user

- Ask before building something new or choosing between options; for visual choices,
  show the options on a test screen first.
- Keep docs/STATUS.md up to date at the end of each milestone and session.

## Way of working

- Build milestone by milestone from PLAN-V1.md; at the end of each, run `pnpm typecheck`,
  check the game in the browser, give a short summary and wait for the user's OK.
- Commit only when the user says so. The user pushes with GitHub Desktop (a second GitHub
  account); never handle tokens.
- The game name is not final ("Cabinet" is a working title): keep it in few places.

## Art rules

- Everything is drawn at 640×360 and scaled to fill the window (`src/main.ts`; the user chose
  fill over whole-number steps on 29 Nov, to lose the black border).
- Only colours from `src/art/palette.ts`. All sprites go through `src/art/painter.ts`,
  so any texture key can later be replaced by a hand-drawn PNG.
- No real people, brands or countries in content; the nation's name is chosen in the lobby.

## Commands

- `pnpm dev`: the client at http://localhost:5173 and the server at ws://localhost:2567.
  For the browser pane, `.claude/launch.json` has them as two entries, "client" and "server"
  (starting both through one `pnpm -r --parallel` hangs Vite inside the pane).
- The pane's stop leaves node processes running: before restarting, stop this project's
  leftover `node` processes (ports 5173 and 2567) or the server fails with EADDRINUSE.
- `pnpm typecheck`, `pnpm build`, `pnpm --filter @cabinet/shared test` (rules and report cards).
