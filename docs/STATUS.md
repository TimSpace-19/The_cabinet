# Status — where we are

_Last updated: 28 November 2026_

Read this first in a new session, then docs/DESIGN.md (rules) and docs/PLAN-V1.md (milestones).
**New account or fresh session after the first one: read docs/HANDOFF.md in full** — it has
everything from the first session, including the exact milestone-3 rules from the draft.

## Done (all committed)

- **Milestone 1** (d5cfc5e): Phaser 4 + TypeScript + Vite client in a pnpm workspace, drawn at
  640×360 and scaled by whole numbers.
- **Milestone 2** (11fb2dd): pixel-art desks for the four ministries (map with tanks, tape
  recorder, money press, typewriter) and the Great Leader's golden desk (mirror, medal board,
  decree book, political capital seal). Hover lifts an object and shows its name; a click shows
  a placeholder message. Keys 1–4 switch ministry, L shows the Leader's desk.
- **Visual pass** (b5bb5b9): sharp pixel text (`src/ui/pixelText.ts`), muted 18-colour palette,
  every object redrawn with bevelled panels, paper grain and hatching.
- The first clickable HTML draft (`draft/index.html`) shows the intended behaviour of every
  object; milestone 3 rebuilt it in the real game.
- **Milestone 3** (built, waiting for the user's OK, **not committed**): the single-player desk.
  - Rules without drawing in `src/game/`: `game.ts` (the `Game` state, clock, reports,
    coup, labour camp, capital; one shared `game` instance), `content.ts` (posts, reports,
    phone lines), `actions.ts` (management actions per ministry, dirty deals, Leader orders).
    All numbers come from the draft (HANDOFF.md section 6).
  - Reports in **style C** (`src/ui/ReportView.ts`): the paper rises from the stack, three
    rubber stamps stand beside it, hovering a stamp shows its effect, clicking flies the stamp
    onto a dashed DECISION box (shake, crooked red ink), then the next report rises.
  - Everything else in **style A** (`src/ui/sheet.ts` = the `Sheet` panel, `src/ui/panels.ts`):
    telephone (lines, unread counts, typing with the keyboard, Enter sends), ministry
    management, secret drawer (coup plan / dirty deals / ledger tabs), State of the Nation
    (classified numbers depend on your post), political capital (paranoia tax doubles a
    repeated order). Esc, the X or a click outside closes a panel.
  - Live desk: report and phone badges, deadline plate, capital seal, HUD, "COUP IN N WEEKS",
    labour camp screen, desk turns gold after a successful coup. Keys 1-4 / L still switch
    post (development), only while no panel is open.
  - In dev builds the console has `cabinet` (the game state) besides `game` (Phaser), e.g.
    `cabinet.sendToCamp('Test', 2); cabinet.changed()`.

## Decisions the user made

- Visual reference is Papers, Please (crisp pixel fonts, readable documents, outlines,
  muted colours), without copying it. Desk **layout stays as it is**.
- Font: **Jersey 10 at 20 px** everywhere, always via `pixelText`/`label` (never Phaser text).
  Body and labels +1 pixel letter spacing, headings and stamps +3. Size 40 only for posters.
- Palette: the muted 18 colours in `src/art/palette.ts` (approved).
- Reports: **click to open, then click a stamp**, with a stamp animation (stamp comes down,
  screen shakes, crooked ink mark). No drag and drop.
- Panel styles (chosen on a test screen, 28 Nov): **reports = style C** (paper on the desk,
  rubber stamps beside it); **every other panel = style A** (big sheet over a dimmed desk).
- Milestone 3 follows the draft's rules only; the extra ideas (quick phone buttons, Leader
  fatigue) wait until multiplayer shows whether they are needed.
- Work style: whenever something is unclear, ask the user instead of guessing.
- Ask the user before building something new or choosing between options; show options
  on a test screen when it is visual.
- Commit only when the user says so. GitHub: github.com/TimSpace-19/The_cabinet (remote
  `origin`); the user pushes with GitHub Desktop.
- The name is still open ("Cabinet" / "The Cabinet" is the working title).

## Next

1. The user tries milestone 3 and gives an OK (or changes); then commit when they say so.
2. Milestone 4: server and lobby (Colyseus, room codes, nation name, game length, portrait,
   drawing the Leader, ministries for 3-5 players). Ask before starting.

## Setup on the Windows PC (28 Nov 2026)

- Node 26 LTS (winget) and pnpm 12.8.1 (`npm i -g`). Windows PowerShell blocks `pnpm.ps1`
  (execution policy), so use **`pnpm.cmd dev`** in PowerShell, or plain `pnpm` in cmd/Git Bash.
- The desktop app's browser pane reads `.claude/launch.json` from the folder **above** the
  repository (`Cabinet/.claude/launch.json`); that copy starts `pnpm.cmd dev` in The_cabinet.

## Known issues and technical debt

- The browser console in the preview pane sometimes shows an old "reading 'resolution'"
  error from an earlier reload; a fresh load and switching desks show no errors.
- Nation name and era length are fixed in `game.ts` until the lobby (milestone 4).
- The other ministers (Max, Anna, Lev, Ivo) are not players yet: coup answers are random
  (draft odds), their chat lines are fixed. Milestone 5 replaces this with real players.
- Leader orders (audit, purge...) only show a message; they hit real players in milestone 5.
- Typed chat only takes characters the font has (Latin); other keyboards fall back to a
  system font for now.
- `src/scenes/FontTestScene.ts` (`?fonts`, `?fonts=doc`) is a tool for choosing fonts; it can
  be deleted once nobody needs it.
