# Numbers that matter (design)

_29 November 2026. Short design: point 4 of the third review ("what is boring")._

## Why

Several numbers on the ministry panels changed no rule, so the buttons that move them felt
empty ("Record harvest!" did nothing; selling a tank was free money). Goal: every number on
a panel either matters a little or is gone. The user approved the mix below.

Approaches considered: give every number a rule (too much for little gain), remove the dead
ones (loses flavour and choices), **the mix** (chosen): four numbers get one small rule,
the headline stays a joke, three counters go.

## Rules

1. **Tanks.** Below **150 tanks** the Army brings **1 less** to a coup (with the loyalty
   bonus as today). "Sell a tank for scrap" becomes **"Sell tanks for scrap": -10 tanks**,
   +80, a trace (my call: 1 tank a time would never reach 150).
2. **Parade.** At **80% or more** the parade hides coups: the Leader gets **no "party"
   rumours** (at the countdown start and two weeks before). The parade fades **2% a week**
   (my call). Everyone still sees the parade on the square.
3. **Official mood.** While it is **99% or more**, the Leader gets **+1 extra capital every
   8 weeks**. It slips **0.1 a week** by itself (my call); "Record harvest!" adds **+0.5**
   (was +0.1). Propaganda decides whether the Leader's capital grows faster.
4. **Election result = legitimacy.** Every full 100% above 100 adds **+1 to the Leader's coup
   defence**, at most **+2** (146% → +0, 200% → +1, 300%+ → +2). After a coup it **resets to
   100%** (was +40): a new Leader starts with none. The plotter's coup numbers include it.
5. **Headline**: stays text only (a joke).
6. **Removed**: the ARRESTS, PRINTED and TAPPED counters (panels, wall chart, view). The
   Secret Police "brings files" instead of "arrests". Files stay (losing a file needs one).

Texts: the Army and Propaganda panels' hints and effect lines, the capital panel's line
about how capital grows, and the Leader's sealed orders mention the new rules where they fit.
All numbers are first guesses for the playtest.

## Left to the builder

Where the drifts run in `tick`, names of helpers, tests in
`packages/shared/test/numbers.test.ts`.
