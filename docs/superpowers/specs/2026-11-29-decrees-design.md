# Decrees (item E) — short design

_29 November 2026, approved by the user._

_Changed 29 Nov: the paper comes every **half year (26 weeks)**, not every quarter; a quarter
was only about 65 s of real time. Read "quarter" below as "half year"._

## Intent

The Leader's golden decree book is "for show" today. The user wants it to be a fun voice
for the Leader: they write decrees in their own words, and every quarter a newspaper prints
them for the whole cabinet to read and laugh at. **Decrees are text only**, with no effect on
the rules (real effects would need something that understands free text, such as an AI; left out).

## Goals / non-goals

- Goal: the Leader types decree titles; each quarter THE DAILY TRUTH shows them to everyone.
- Non-goal: any rule effect of a decree; decree bodies written by players; editing others'.
- Anti-goal: a paper that overflows or a sheet that is fiddly to type in.

## Approaches

1. **Collected per quarter, printed every 13 weeks** (chosen: it is what the user described).
2. A paper for every decree at once: rejected, the user asked for a quarterly paper.
3. Decrees with chosen effects: rejected for now (too complicated, see intent).

## Design

- **Decree book (Leader only)**: a style-A sheet. The Leader types a **title** (keyboard,
  like the phone) and adds it with Enter or SIGN. The sheet lists this quarter's
  decrees waiting to be printed.
- **Every 13 weeks** a quarterly THE DAILY TRUTH spins onto every desk (same spin and sound
  as the coup paper): the Leader's portrait, "NEW DECREES", and each decree as its own title
  with grey meaningless "text" lines under it.
- Coup and failed-plot papers stay separate and still come at once.

## Calls made by Claude (the user accepted them)

- At most **3 decrees per quarter, 40 letters each**; a fourth pushes the oldest off.
- **No decrees**: the paper still comes, headline
  "THE GREAT LEADER HAS NOTHING TO ADD. ALL IS WELL."
- **After a coup**, the old Leader's unprinted decrees are thrown away.
- The end-of-era results list what each Leader decreed.
- The server (the `World`) keeps the decrees and the quarter clock; the offline `?desk`
  behaves the same. The briefing's "for show" line changes.
- A **`?decrees` test screen** shows 2-3 looks for a paper with several decrees; the user
  picks one before it is finished.

## Left to the builder

The exact layout of the sheet, how the quarterly paper and a coup paper in the same week
are ordered (coup first), and how typed characters are limited (the font's Latin set).
