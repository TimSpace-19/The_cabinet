# The labour camp mine (design)

_29 November 2026. Short design: point 3 of the third review ("what is boring")._

## Why

In the labour camp you get a black screen and a countdown for 20-40 seconds: nothing to do
while everyone else plots. The user wants the camp to be something you **do**: dig your way
out of a mine. It should still feel like the punishment for losing, so it takes about a minute.

Goal: the camp is a short, active, funny mini game whose length you partly control.
Non-goals: no chat or other contact from the camp (a later idea); no anti-cheat.
Anti-goal: the camp must not become trivially short, and an absent player must not be stuck
forever.

## Approaches considered

- Pure timer (today): nothing to do.
- **Dig a quota to get out** (the user's idea). Chosen.
- Keep the timer and let digging shorten it (my first proposal): the user preferred a quota,
  with a backstop instead of a minimum.

Quota by sentence (the user chose **B, the quota follows the sentence**, over "always 50").

## Rules

- A sentence is **short** or **harsh**:
  - **Short: 50 ore**, released anyway after **2 minutes** (24 game weeks). Audits (the
    Leader's and the state audit) and the 1-month purge.
  - **Harsh: 80 ore**, released anyway after **4 minutes** (48 game weeks). The 2-month
    purge, the automatic purge at 85% suspicion, and a failed coup.
- You dig with **Space or a mouse click** on the rock. **Each ore takes 4 hits**, and a
  swing of the pickaxe takes about **0.3 s** before the next hit counts (my call: this makes
  50 ore about a minute and 80 about a minute and a half, however fast you mash). Holding
  Space down does not repeat.
- The client counts hits; each finished ore is one action to the server
  (`{ t: 'dig' }`). The server counts ore, ignores digging outside the camp, and releases
  the player at the quota. No limits against cheating (the user's call).
- Release works as today (suspicion 30, traces 0, "back from the labour camp" notice), with
  a fresh reading noise. The notice says whether you dug your way out or the guards forgot
  you.
- Everything else about the camp stays: a third of the cash confiscated, medals stripped,
  skim off, no reports, no actions.
- Test players in the camp dig one ore every few weeks by themselves, so they get out before
  the backstop about half the time (my call).

## The mine screen

- Replaces the black camp screen: a pixel-art mine with a rock face, the prisoner with a
  pickaxe, an ore counter ("ORE 12 / 50"), the reason (as today), and in small print when the
  guards release you anyway.
- Each hit: the pickaxe swings, the rock chips and the stamp sound or a new CC0 sound (asked
  first, as always). Each ore: a lump drops into a cart. Absurd foreman lines now and then
  ("THE QUOTA LOVES YOU", "ORE IS FREEDOM").
- **The look is chosen on a `?mine` test screen first** (two or three options), as with every
  visual before.

## Left to the builder

Field names (`ore`, `quota`), mapping today's sentence weeks to short or harsh, the foreman
lines, and tests in `packages/shared/test/mine.test.ts`.
