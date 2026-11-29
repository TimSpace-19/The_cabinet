# Coup incentives and the Leader's paranoia: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pretenders change sides instead of sinking a coup, joiners of a winning coup earn comrade pay, and the Leader sees noisy CALM / NERVOUS / SHIFTY words instead of exact suspicion.

**Architecture:** All rules live in `packages/shared/src/rules/world.ts` (the server is the referee); the view (`view.ts`) carries the new fields; the client only displays them.

**Tech Stack:** TypeScript, node:test via tsx, Phaser 4 client.

**Spec:** `docs/superpowers/specs/2026-11-29-coup-incentives-design.md`

## Global Constraints

- Comrade pay: **25 a week** (`SCORE_PER_WEEK_AS_COMRADE`), counted in `scoreOf` like weeks as Leader.
- Readings: suspicion + hidden noise in **±15** (`SUSPICION_NOISE`), **CALM < 40**, **NERVOUS 40-69**, **SHIFTY 70+**; noise redrawn every 4 weeks and on return from the camp.
- Ministers still see their own exact suspicion; the purge at 85% is unchanged; bots keep reading the true state.
- Pixel font only (`pixelText`/`label`); texts must fit their buttons and rows.

## Review Focus

- A coup with only pretenders (no joiners) that still succeeds: no comrade pay, the new Leader is told who pretended.
- A comrade in the labour camp: no pay that week, pay resumes after.
- The Leader who crowned comrades falls: every comrade's pay stops, including after a later coup by someone else.
- A minister back from the camp: fresh noise, reading still one of the three words.
- `scoreOf` called with objects that lack `weeksAsComrade` (old callers, results): treated as 0.

---

### Task 1: Coup rules (pretenders, rewards, comrade pay)

**Files:** Modify `packages/shared/src/rules/world.ts`, `packages/shared/src/rules/view.ts`; Test: `packages/shared/test/incentives.test.ts`

**Produces:** `PlayerState.comradeOf: string | null`, `PlayerState.weeksAsComrade: number`, `SCORE_PER_WEEK_AS_COMRADE = 25`, `scoreOf(p: { swiss; cash; weeksAsLeader; weeksAsComrade? })`, `PlayerView.weeksAsComrade`, `FinalScore.weeksAsComrade`.

- [ ] Tests: a pretender's power moves to the defence (real `coupNumbers` defence rises by `powerOf(pretender)`, the plotter's view unchanged); a strong coup with one pretender still succeeds and the pretender gets nothing; a failed coup pays **every** pretender +200 and suspicion -20; the new Leader gets a notice naming pretenders; joiners earn 25 a week while that Leader rules, not in camp, and stop when the Leader falls; `scoreOf` counts comrade weeks.
- [ ] Implement in `coupNumbers` / `resolveCoup` / `tick`; run `pnpm --filter @cabinet/shared test`.

### Task 2: The Leader's noisy readings

**Files:** Modify `world.ts`, `view.ts`; Test: `incentives.test.ts`

**Produces:** `type Reading = 'calm' | 'nervous' | 'shifty'`, `readingOf(suspicion: number, noise: number): Reading`, `SUSPICION_NOISE = 15`, `PlayerState.noise: number`, `OtherPlayer.reading?: Reading` (Leader only), `OtherPlayer.suspicion?` now only your own.

- [ ] Tests: `readingOf` cut-offs (39 calm, 40 nervous, 69 nervous, 70 shifty, noise applied); the Leader's view has `reading` and no `suspicion` for ministers; a minister sees only their own suspicion; noise stays within ±15 and changes over 4-week ticks.
- [ ] Implement; run the tests.

### Task 3: Client and texts

**Files:** Modify `apps/client/src/ui/panels.ts` (cabinet tags, capital panel row "INFORMANTS SAY", PRETEND button text, comrade row in YOU), `apps/client/src/game/briefing.ts`, `apps/client/src/scenes/LobbyScene.ts`, `apps/client/src/scenes/DeskScene.ts` (results explanation).

- [ ] Show readings as words (SHIFTY red); update rule texts; `pnpm typecheck`; check the Leader's capital panel, wall chart and an invitation in the browser (`?desk`).
