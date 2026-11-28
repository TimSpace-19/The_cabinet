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
  object; milestone 3 rebuilds it in the real game.

## Decisions the user made

- Visual reference is Papers, Please (crisp pixel fonts, readable documents, outlines,
  muted colours), without copying it. Desk **layout stays as it is**.
- Font: **Jersey 10 at 20 px** everywhere, always via `pixelText`/`label` (never Phaser text).
  Body and labels +1 pixel letter spacing, headings and stamps +3. Size 40 only for posters.
- Palette: the muted 18 colours in `src/art/palette.ts` (approved).
- Reports: **click to open, then click a stamp**, with a stamp animation (stamp comes down,
  screen shakes, crooked ink mark). No drag and drop.
- Ask the user before building something new or choosing between options; show options
  on a test screen when it is visual.
- Commit only when the user says so. GitHub: github.com/TimSpace-19/The_cabinet (remote
  `origin`); the user pushes with GitHub Desktop.
- The name is still open ("Cabinet" / "The Cabinet" is the working title).

## Next: milestone 3, desk interactions (single player)

Not started. Rebuild the draft's behaviour in Phaser, in the new visual style:
1. Report stack opens a large, readable document; stamp choices with the stamp animation;
   reports expire as weeks pass (1 week = 5 s).
2. Telephone: chat lines (cabinet, private, conspiracy group).
3. Ministry machine / nameplate: that ministry's management panel.
4. Drawer and ledger: coup plan, dirty deals, ledger history; traces and suspicion.
5. Wall chart: "State of the Nation" overview with classified numbers.
6. Leader's seal: political capital actions.

## Known issues and technical debt

- The browser console in the preview pane sometimes shows an old "reading 'resolution'"
  error from an earlier reload; a fresh load and switching desks show no errors.
- Placeholders in `DeskScene.ts` (nation name, era length, capital, report count) until the
  game state exists.
- `src/scenes/FontTestScene.ts` (`?fonts`, `?fonts=doc`) is a tool for choosing fonts; it can
  be deleted once nobody needs it.
