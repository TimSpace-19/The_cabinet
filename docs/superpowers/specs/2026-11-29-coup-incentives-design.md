# Coup incentives and the Leader's paranoia (design)

_29 November 2026. Short design: a small change from the third review ("what is boring")._

## Why

The review found two things that would flatten the playtest:

1. **Joining a coup is a bad deal.** PRETEND is free, pays +200 and suspicion -20 when the
   coup fails, and one pretender always sinks the coup. Thinking players would pretend or
   report, so coups would almost never succeed and the main event would be predictable.
2. **The Leader sees every minister's exact suspicion.** The Leader's job turns into "purge
   the highest number" instead of reading people, and nothing ministers say matters.

Goal: JOIN / PRETEND / REPORT is a real choice, and the Leader has to guess.
Non-goals: no new panels, no new orders, no change to how suspicion rises or falls.
Anti-goal: the Leader must not be left with nothing to go on.

## Approaches considered

Fix 1, the coup (the user chose **C, both**):
- A. Pretending becomes a gamble: a pretender no longer sinks the coup automatically.
- B. Joiners get paid while the new Leader rules.
- C. Both. Chosen: A alone still makes joining pay little; B alone still lets one pretender
  kill every coup.

Fix 2, what the Leader sees (the user chose **B**):
- A. Three words (CALM / NERVOUS / SHIFTY): honest, but still a ranking to purge from.
- B. The same three words, shifted by hidden noise each month, so they can be wrong. Chosen.
- C. Nothing at all: pure paranoia, but a quiet table leaves the Leader blind.

## Fix 1: the coup

- **Pretenders change sides instead of sinking the coup.** At resolution a pretender adds
  nothing to the coup's strength and adds their coup power to the Leader's defence. The
  plotter still sees them counted as joiners (unchanged).
- **The pretender's reward depends on the outcome.** Coup fails: every pretender gets +200
  and suspicion -20 (today only the first does). Coup succeeds: pretenders get nothing.
- The failure message names the pretenders as before ("X told the Leader everything").
  If a coup succeeds despite pretenders, the new Leader is told privately who only pretended
  (my call: it gives the new Leader something to act on).
- **Comrades of the revolution.** Everyone who really joined a successful coup earns **25 a
  week** (half the Leader's 50) for as long as that Leader rules. It counts in the final score
  the same way weeks as Leader do. It stops when that Leader falls. No pay during weeks in the
  labour camp (my call). A comrade who later plots against their own Leader keeps it until
  the Leader falls.
- REPORT is unchanged (+200 and suspicion -20 at once).
- Text: the sealed orders, the lobby rules (HOW TO PLAY), the results screen and the ledger
  mention the comrade pay; the invitation explains that pretending pays only if the coup fails.

## Fix 2: the Leader's view of suspicion

- The Leader's view no longer carries each minister's suspicion number. It carries a word:
  **CALM** (under 40), **NERVOUS** (40-69), **SHIFTY** (70+), worked out from suspicion plus a
  hidden **±15** per minister.
- The hidden shift is drawn again **every 4 weeks** (with the capital tick), and fresh for a
  minister who returns from the camp.
- Ministers still see their own exact suspicion. The automatic purge at 85% stays.
- Client: the capital panel, the cabinet lines and the wall chart show the word (SHIFTY in
  red). The Leader's sealed orders say the readings are informants' guesses and can be wrong.
- The test players read the world directly, so the bot Leader keeps using the true numbers
  (they are development helpers only).

## Left to the builder

Names of the new fields, where the noise is stored, test layout (a new
`packages/shared/test/incentives.test.ts`), and keeping existing tests green.
The numbers (25 a week, ±15, 40/70) are first guesses for the playtest.
