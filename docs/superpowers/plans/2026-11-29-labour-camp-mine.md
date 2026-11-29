# The labour camp mine: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The labour camp becomes a mine: dig a quota of ore (Space or click) to get out, with a time backstop.

**Architecture:** The server counts ore and releases (`packages/shared/src/rules/world.ts`); the client handles hits, swings and the mine scene. The look is chosen on a `?mine` test screen before the camp screen uses it.

**Tech Stack:** TypeScript, node:test via tsx, Phaser 4.

**Spec:** `docs/superpowers/specs/2026-11-29-labour-camp-mine-design.md`

## Global Constraints

- Short: **50 ore**, backstop **24 weeks** (2 min). Harsh: **80 ore**, backstop **48 weeks** (4 min).
- Short = both audits and the 1-month purge; harsh = the 2-month purge, the 85% purge, a failed coup.
- **4 hits per ore**, a swing takes **300 ms**; Space and click both dig; holding Space does not repeat.
- No anti-cheat. Palette colours and `pixelText`/`label` only; sprites through `painter.ts`.

## Review Focus

- A dig arriving after release (late packet, double click on the last ore): ignored, no negative or extra ore.
- Reload mid-camp: the scene resumes from the server's ore count.
- A second sentence while already in the camp (e.g. state audit): not possible today (camp players are skipped); keep it so.
- The game ending while in the camp: results show as usual.
- Space typed while a panel is open just before arrest: the mine still gets keys (panels close on arrest).

---

### Task 1: Mine rules

**Files:** Modify `packages/shared/src/rules/world.ts`, `view.ts`, `bots.ts`, tests calling `sendToCamp`; Test: `packages/shared/test/mine.test.ts`

**Produces:** `type Sentence = 'short' | 'harsh'`; `CAMP_SENTENCES: Record<Sentence, { ore: number; weeks: number }>`; `HITS_PER_ORE = 4`; `SWING_MS = 300`; `sendToCamp(p, reason: string, sentence: Sentence, weeks = CAMP_SENTENCES[sentence].weeks)`; `PlayerState.ore`, `PlayerState.quota`; `PlayerView.ore`, `PlayerView.quota`; action `{ t: 'dig' }`.

- [ ] Tests: each sender maps to short/harsh (audit order 50/24, purge 1 month 50/24, purge 2 months 80/48, failed coup 80/48, 85% purge 80/48); 50 digs release at once (campWeeks 0, notice says dug out); 49 digs then the backstop releases ("the guards forgot you"); dig outside the camp does nothing; other actions in the camp still refused; view carries ore/quota; test players get out of the camp.
- [ ] Implement (`release(p, dug)` shared by both ways out); run `pnpm --filter @cabinet/shared test`.

### Task 2: `?mine` test screen with look options (stop for the user's choice)

**Files:** Create `apps/client/src/art/mine.ts`, `apps/client/src/ui/mine.ts` (`MineView`: draws the mine in a container, `hit()`, `setOre(ore, quota)`), `apps/client/src/scenes/MineTestScene.ts`; Modify `apps/client/src/main.ts`.

- [ ] Two or three looks (keys switch them), digging works with Space and click, counter and foreman lines; `pnpm typecheck`; show the user.

### Task 3: The camp screen uses the chosen look

**Files:** Modify `apps/client/src/scenes/DeskScene.ts` (`showCamp`), `apps/client/src/game/game.ts` if needed.

- [ ] Replace the black screen with `MineView`; each finished ore sends `{ t: 'dig' }`; browser check in `?desk` (send yourself to the camp from the console); update STATUS.md.
