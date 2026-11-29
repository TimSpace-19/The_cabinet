# Reports, version 2 (review item C) — design

_29 November 2026. Status: waiting for the user's approval._

## Why

Today there are 5 report cards in one deck shared by every desk. Over a 6-year era a player
gets about 80 reports, so the same five come back again and again: stamping becomes
click, click, click. Most stamp effects are only words ("Unrest +3"), and an expired report
does nothing although it says "the default happened".

The user wants reports that:

- **never feel repetitive**: no card more than **twice** in one era, even the longest;
- **are funny**: satire written for each desk (the Treasury is asked for a ballroom in the
  capital big enough to be seen from the neighbouring country, and so on);
- **sometimes matter, a little**: some stamps change real numbers, for example winning the
  army over helps your coup. Not big, not on every card;
- **tell small stories (follow-ups)**: a stamp can come back weeks later with its
  consequences;
- **connect players (cards between desks)**: a stamp can put a new report on another
  minister's desk at once; you never wait for them. Two friends can profit together (the Army
  asks the Treasury for money "and a little extra", the Treasury pads it, both pocket some
  and both leave a trace), or the other player can use it against you.

## Goals

- 40 cards for each of the five desks (Army, Secret Police, Treasury, Propaganda, Great
  Leader) and 30 shared cards that can reach any desk: 230 drawable cards.
- About 40 more cards that only arrive as follow-ups or from another desk.
- Every effect a stamp shows really happens.
- Ignoring a report has a real (usually bad) result.

## Non-goals

- No change to how a report looks or is stamped (style C stays: paper rises, three stamps,
  stamp flies onto DECISION).
- No change to how a coup is counted, except the small "backing" bonus below.
- Decrees (item E) are separate and come after this.

## Anti-goals (a failure even if it works)

- Cards that are long to read: a body is at most about three short lines, like today's.
- Reports that decide the game: one stamp never moves a number by more than about a third
  of what a ministry action does.
- Jokes about real people, brands or countries (DESIGN.md rule). The nation's name comes from
  the lobby.
- A shown effect that does not happen, or a hidden effect that punishes without warning
  (a follow-up may surprise, but the stamp says "it comes back").

## The numbers

Reports arrive every 4 weeks per player, plus 3 at the start (unchanged).

| Era | Reports per player | Pool needed for at most 2 of each |
|---|---|---|
| 3 years | about 42 | 21 |
| 6 years | about 81 | 41 |
| 10 years | about 133 | 67 |

A player draws from their desk's 40 plus the 30 shared = **70**, enough for 10 years.
Merged desks (3-4 players: Force = Army + Police, Wealth = Treasury + Propaganda) draw from
both desks' cards.

## Approaches

- **A. Cards as plain data** (chosen). Each stamp lists a few fixed kinds of effect (below).
  Writing 270 cards is writing text; every effect works the same everywhere; the effect line
  under a stamp can be built from the data, so it never lies.
- **B. Each card is code** (a `run` function like ministry actions). Anything is possible,
  but every card is programming and effects drift apart.

A covers everything asked. The user handed the "how" to Claude; A is Claude's call.

## Design

### Card format

```ts
interface ReportCard {
  id: string;              // 'treasury.ballroom', unique, never shown
  desk: Post | 'leader' | 'shared';
  from: string;            // 'Office of the Great Leader'
  due: number;             // weeks before it expires
  body: string;            // may use {nation}, {leader}, {army}, {police}, {treasury}, {propaganda}, {sender}
  note?: string;           // pencilled in the margin
  choices: StampChoice[];  // 2 or 3
  otherwise: number;       // index of the choice applied when it expires
  only?: 'drawn' | 'followup' | 'sent'; // default 'drawn'
}

interface StampChoice {
  label: string;           // 'APPROVE 4,000'
  flavour?: string;        // 'The Leader is pleased' (words only)
  effects: Effect;
}
```

Placeholders become the current holder's name ("Minister Ivo") or the ministry title when the
post is empty. `{sender}` is the player who sent a card between desks.

### Effects (all optional, all small)

| Field | What happens | Typical size |
|---|---|---|
| `money` | your ledger (positive leaves 1 trace, as today) | ±40 to ±150 |
| `suspicion` | your suspicion | ±2 to ±8 |
| `traces` | extra traces | +1 |
| `backing` | **new**: coup strength for you (a regiment, a crowd, a general who owes you) | ±1 |
| `guard` | **new**, Leader only: extra coup defence | +1 |
| `nation` | public numbers: tanks, army loyalty, inflation, budget, mood, parade readiness | small |
| `followup` | `{ card, weeks }`: that card lands on your stack later | 3-12 weeks |
| `send` | `{ to: post or 'leader', card }`: lands on that holder's stack now | — |
| `share` | money for the sender when the receiver stamps this choice of a sent card | ±40 to ±150 |
| `on` | `{ post, file / owes / suspicion }`: the old "anonymous citizen" specials, aimed at a post's holder | — |

**Backing and guard:** each player has `backing` from -2 to +2, added to the strength of their
own coup; the Leader has `guard` from 0 to 2, added to defence. Both reset to 0 after any coup
(success or failure) and when the player goes to the labour camp. The coup screen and the
ledger show your own backing ("The 4th Tank Regiment remembers you: +1").

**Nation numbers** move the stats the State of the Nation panel and the window already show
(inflation → bread queue, parade readiness → parades), so stamps visibly change the square.

### The effect line under a stamp

Built from `flavour` plus the effects: "The Leader is pleased · suspicion -3 · it comes
back". Sent cards say "goes to the Treasury". Hidden numbers stay hidden in the same way the
State of the Nation hides them for your post ("army loyalty changes" instead of "+4").

### Deck

- Each player has their own shuffled deck of their desk's cards plus the shared ones, drawn
  without putting back. When it is empty it is shuffled again (the second time round).
- A post change (coup, reshuffle) switches to the new desk's deck; cards seen at the old desk
  still count.
- The first 3 reports of an era come from the deck as well (no fixed opening three).
- `only: 'followup' | 'sent'` cards never enter a deck.

### Follow-ups

A stamp with `followup` schedules the card for that player; it lands on their stack when its
week comes (if the stack is full it waits a week). Chains are at most 3 cards long. If the
player is in the labour camp it waits until they are back.

### Cards between desks

A stamp with `send` puts the card on the stack of whoever holds that post, at once, with the
sender remembered for `{sender}` and `share`. The sender's own report is finished; they do not
wait. If the post is yours (merged desk), empty, or its holder is in the labour camp, the
card is not sent and the stamp says "Nobody at the Treasury answers" (the rest of its effects
still happen). The receiver gets a notice ("A request from the Army is on your desk").

### Expiry

When a report runs out, its `otherwise` choice is applied and the notice says what happened:
"Report 4417 expired · you did nothing · suspicion +5".

### Writing

- Cards live in `packages/shared/src/rules/reports/`, one file per desk plus `shared.ts`.
- Tone: deadpan bureaucratic satire, like the five existing cards (kept and converted).
- A check script (or test) fails if an id repeats, a `followup`/`send` points to a missing
  card, `otherwise` is out of range, a body is too long for the paper, or a placeholder is
  unknown.
- Test players (bots) stamp sent cards too, mostly with the safe choice.

## Order of work

1. **Engine**: new format, effects, backing/guard, deck, follow-ups, cards between desks,
   expiry, effect line, check script; the 5 old cards converted plus a handful of new ones
   with every effect kind; a `?reports` test screen to read any card on the real paper.
   Stop for the user's OK.
2. **Writing, one desk per batch**: Treasury, Army, Secret Police, Propaganda, Great Leader,
   shared. Each batch (40 cards with their follow-ups and cards between desks) is shown to the
   user as a readable list before it goes in; the user marks what is not funny.
3. Balance check in a headless 10-year simulation (no card more than twice; ledgers and
   suspicion stay in the usual range), then `pnpm typecheck` and a browser check.

## Left to the builder

- Exact numbers within the sizes above.
- Which nation numbers each desk's cards touch.
- How `{leader}` reads when the reader is the Leader ("you").
