# Handoff — everything from the first session

_Written 28 November 2026, at the end of the first long session (one Claude account), so a
session in another account can continue without losing anything. Read this once in full;
afterwards docs/STATUS.md is the short, current summary._

The user (Tim) is switching Claude accounts only to spread usage. The project, the folder
(`/Users/tim/Claude/Cabinet`) and the GitHub repository stay the same.

---

## 1. Who the user is and how to work with them

- Writes short messages, often by voice, in English that is not his first language: read for
  intent, not wording ("make really bigger" turned out to mean "more space between letters").
  When a message is ambiguous, ask with concrete options instead of guessing.
- **Ask before doing.** He said: "Before doing, please ask, and if you have questions, also ask."
  Explain the plan in a few lines and wait for an OK before building anything new.
- **Show visual choices, don't describe them.** Fonts were chosen on a test screen with numbered
  rows; this worked well. Do the same for art, colours and layouts.
- Likes discussing ideas first, then building. Likes Claude's own opinions and recommendations
  (he asked for them explicitly), but makes the final call himself.
- **Commit only when he says so.** He pushes with GitHub Desktop. Never handle tokens.
- Works on a Mac. Don't use F-keys as shortcuts (they are media keys); plain letters are fine.
- Keep answers short; no recaps of code.
- He runs `pnpm dev` himself sometimes: if a preview server already uses port 5173, Vite refuses
  to start a second one ("Found another Vite dev process"). Either open the running one or
  stop the preview server first.

## 2. The game

Online 2D political satire party game for friends (3–10 players; **develop and test with 5**).
Working title **Cabinet** (repository: The_cabinet). The name is not final.

### Inspirations and tone
- **Papers, Please** (desk, documents, stamps, crisp pixel fonts) and **Beholder** (paranoia,
  surveillance, silhouettes). Use them as reference only; never copy their look, names or layout.
- Dark satire mixed with the absurd. References for the regime: Sacha Baron Cohen's film
  *The Dictator*, North Korea, the Central African Empire under its emperor. Everything in the
  game is fictional: no real people, brands or countries.
- Rule: **serious mechanics, absurd text.** Purges and betrayal work for real; the jokes live in
  documents and events.
- Running gag (the user's own): the election result is **146%**, with no explanation. Each new
  Leader's result must beat the previous one.

### Core loop (all agreed)
- Lobby: room code, **nation name** (free text plus suggestions: People's Republic of Kolmia,
  Glorious Empire of Vostrania, United Provinces of Zemblaria, Most Democratic Republic of
  Ostrovia, Eternal Sultanate of Grand Pevnia), Leader-portrait customisation (cap, moustache,
  sunglasses, medals), game length, then **"Draw the Great Leader"**: random first Leader, random
  ministries for everyone else.
- Goal: stay in power as long as possible; ministers try to overthrow the Leader. After a
  successful coup the instigator becomes Leader and the old Leader becomes a minister.
- **Scoring:** every player has a **secret bank account** (the ledger), filled by corruption.
  Final score = ledger + days as Leader × a fixed amount. The Leader earns a salary but is
  watched closely, so skimming is harder for them; the Leader can investigate others' corruption.
- **Real time, no day/night phases:** 1 game week = 5 seconds. Length chosen at the start:
  Short 3 years (~13 min), Normal 6 years (~26 min), Long 10 years (~43 min). The user wanted
  flexible length ("short with 2 dictators or long with 10"); counting time instead of reigns
  was agreed because a strong Leader could otherwise make a game endless.
- **No player elimination:** a purged or failed plotter goes to the **labour camp** for a while
  (the Leader chooses the shorter or longer sentence; longer costs more), then returns. A purged
  minister keeps their bank account unless it is confiscated.
- **Chat:** Discord voice outside the game, plus an in-game text chat on the telephone: public
  cabinet line, private lines, group conspiracies. The Secret Police can tap a line.
- **Political capital** (idea taken from Democracy 4): the Leader spends capital on audits,
  reshuffles, purges, loyalty oaths. Capital builds up over time; repeating an order soon costs
  double ("paranoia tax"). Cost can depend on the target (purging the Army is expensive).
- **The public is satire, not a mechanic:** the official mood is always 99.8% "delighted"; only
  the Secret Police sees the real mood, which secretly adds a little to coup strength.
- Confiscated money goes to the Leader personally. Audit results are private (the Leader can
  announce them, use them as blackmail or invent accusations).

### Ministries by player count (user's order)
| Players | Ministries besides the Leader |
|---|---|
| 3 | Force (Army + Secret Police), Wealth (Treasury + Propaganda) |
| 4 | Army, Secret Police, Wealth |
| 5 | Army, Secret Police, Treasury, Propaganda |
| 6 | + Foreign Affairs (globe: recognition of a new Leader, embassy escape, foreign bribes) |
| 7 | + Justice (gavel, pre-written verdicts, show trials, labour camp trains) |
| 8 | + Communications (switchboard: who calls whom, cutting lines) |
| 9 | + Science and Education (blackboard: inventions as favours, textbooks) |
| 10 | + Space Programme (model rocket: a budget nobody audits) |
| later update | + Joy (applause meter; a parade can hide a coup). User: keep max 10, Joy later. |

Ideas discussed and not used: Agriculture, Health, Railways, Archives, Protocol, Weather,
Statues as separate ministries (their jokes can live in documents instead). Protocol's
"official photo with the Leader, erase people after a purge" belongs to Propaganda.

### The desk (all objects, no classic menus)
Agreed with the user, built as art in milestone 2, behaviour comes in milestone 3:
- **Report stack** with a countdown plate → opens a report; **click a stamp choice**; stamp
  animation (stamp comes down, screen shakes, ink lands slightly crooked). The user chose
  click-with-animation over drag-and-drop.
- **Telephone** → chat.
- **Each ministry's own object = that ministry's management** (the user asked for this):
  Army map with toy tanks, Secret Police tape recorder with headphones, Treasury money press,
  Propaganda typewriter.
- **Drawer and ledger** → coup plan, dirty deals, ledger history (the user wanted a place for
  coups and shady moves).
- **Wall chart "State of the Nation"** → every number in one place (the user asked for this).
- Leader's desk: mirror instead of portrait, 40-medal board, golden decree book, golden phone,
  **political capital seal**, velvet and gold.

## 3. Visual direction (decisions in order)

1. Figma was tried for a "professional draft" but the user's Figma Starter plan hit its MCP
   tool-call limit; **don't use Figma** unless the user upgrades. An empty file
   "Cabinet — visual draft" exists in his Figma team.
2. A clickable HTML draft was built instead: `draft/index.html`. It is the **reference for the
   behaviour and numbers of milestone 3** (see section 6).
3. Style agreed: Papers-Please-like pixel art, "Cold War noir" offices for ministers, **dictator
   kitsch (gold, velvet, medals) for the Leader**; when you become Leader your desk turns gold.
   Characters are faceless silhouettes. Constructivist posters.
4. "Alive desk" ideas, all approved for later (milestone 6): window with day/night, weather and
   the square (parades, statues, queues, tanks); the desk reflects your situation (gold pen and
   cigar box when rich, flickering lamp and a shadow at the window when suspected, coffee
   rippling during a coup countdown, papers spilling with many traces); portraits change after a
   coup; small physical animations; sound.
5. Art is drawn **by Claude in code** (pixel art from one palette); free or cheap assets are
   welcome where they fit. Every texture can later be replaced by a hand-drawn PNG.
6. The user then said the first pixel desk had unreadable fonts and objects not good enough,
   and asked to look more like Papers, Please. Agreed: **keep the layout**, fix fonts, mute the
   palette, redraw objects with more craft (done in the visual pass).
7. **Fonts** (chosen on the `?fonts` / `?fonts=doc` test screens): one pixel font,
   **Jersey 10 at 20 px**, rendered sharp. Documents and labels **+1 px** letter spacing
   ("8+1"), headings and stamp marks **+3** ("8+3"). The user rejected Pixelify Sans for
   headings ("left one is better"). Size 40 (exact double) is allowed for posters.
8. **Palette:** 18 muted colours (approved), see `src/art/palette.ts`.

## 4. Technology and code map

- Node 24, **pnpm 12** workspace. Client in `apps/client`: **Phaser 4.2** (installed instead of
  the planned Phaser 3; API mostly the same), **TypeScript 7**, **Vite 8**. Server comes in
  milestone 4 (`apps/server`, planned: Node + Colyseus, server owns all hidden state).
- Fonts are bundled through Fontsource (all OFL): Jersey 10 (used), plus Silkscreen, Tiny5,
  Micro 5, Pixelify Sans, VT323, Courier Prime (only on the test screen; can be removed later).
- `pnpm dev` (http://localhost:5173; `.claude/launch.json` → "client"), `pnpm typecheck`,
  `pnpm build`. Open `?fonts` or `?fonts=doc` for the font test screens. In dev builds the game
  is reachable in the browser console as `window.game`.

| File | What it does |
|---|---|
| `src/main.ts` | Starts Phaser at 640×360 with whole-number zoom (`fitZoom`); loads fonts first. |
| `src/config.ts` | `VIEW_W/H`, `WEEK_MS = 5000`, `TEXT` styles (body, label, heading), text metrics `TEXT_INK_TOP = 5`, `TEXT_CAP = 11`, `TEXT_LINE = 14`. |
| `src/art/palette.ts` | The 18 colours, `hex()`, `css()`, and `RAMP` (light/dark neighbour of each colour for bevels). |
| `src/art/painter.ts` | `Painter`: `rect`, `px`, `frame`, `clear`, `panel` (outline + bevel, optional rounded corners), `grain`, `hatch`, `dither`, `ellipse`, `disc`, `ring`, `line`, `dropShadow` (dithered shadow that follows the shape), `ditherEllipse` (lamp light), `vignette`. `paintTexture(scene, key, w, h, draw)` creates or replaces a canvas texture. |
| `src/ui/pixelText.ts` | `PixelText`: renders text with a font, then snaps every pixel to on/off in one palette colour. Supports align, line gap, letter spacing. |
| `src/art/objects.ts` | Every desk object as a function returning a container (texture + labels): poster, portrait, wallChart, windowView, reportStack, timerPlate, stampAndPad, telephone, nameplate, ledger, drawer, badge, `machine(post)`, mirror, medalBoard, decreeBook, capitalSeal. `label()` places text by the **top of its capitals**. Themes `MINISTER_THEME`, `LEADER_THEME`. |
| `src/scenes/DeskScene.ts` | Builds a desk for a view (`army`, `police`, `treasury`, `propaganda`, `leader`), the room background, top bar, hover tooltip and click toast. Keys 1–4 / L restart the scene with another view. Placeholders: nation, era, capital, counts. |
| `src/scenes/FontTestScene.ts` | Font comparison screens. |
| `src/game/calendar.ts` | `dateLabel(week)`, `shortDateLabel(week)` ("24 APRIL · YEAR 4"), `weeksInEra(years)`. |
| `draft/index.html` | The HTML draft with all milestone-3 behaviour (self-contained). |

Text facts: Jersey 10 at 20 px with +1 spacing is about **7.9 px per character**; capitals are
11 px tall and start 5 px below the text image's top. The top bar is 22 px; the wall ends at
y = 150; the desk front starts at y = 347.

Desk layout (640×360, minister): poster (50,30), wall chart (172,32), portrait (286,26),
window (494,30), report stack (30,166) with badge (132,158) and timer plate (30,312), stamp
(168,270), ministry machine (236,162, 200×110), telephone (482,182) with badge (584,176),
nameplate (440,284, 168×36), coffee ring (400,302), drawer (260,347), ledger (286,328).
Leader: medal board (48,30), mirror (286,24), window with curtains (478,30), decree book
(226,160, 220×112), capital seal (372,282) with "CAPITAL" under it.

Pitfalls learned:
- Never remove/replace a texture that a visible image still uses (Phaser 4 then throws
  "Cannot read properties of null (reading 'resolution')"). Shared textures like `badge` are
  painted once (guarded with `textures.exists`).
- The preview pane is about 800 px wide, so the game shows at a 1.25× zoom there and dithering
  looks stripy; at a real window size the zoom is a whole number. For screenshots, emulate
  1280×720.
- Phaser's own `scene.add.text` gives blurry text: always use `label()` / `PixelText`.

## 5. Git and GitHub

- Remote `origin` = https://github.com/TimSpace-19/The_cabinet.git, branch `main`.
- Commits: d5cfc5e milestone 1, 11fb2dd milestone 2, b5bb5b9 visual pass. The handoff files
  (STATUS.md, this file, CLAUDE.md changes) are committed when the user says so.
- The user had cloned the empty GitHub repository into a subfolder by mistake; it was removed
  and the project connected instead. He pushes with GitHub Desktop.
- The commit author is currently the git identity TimSpace-19. The user once mentioned a
  "second GitHub account"; if he wants another author, he sets it per repository himself.

## 6. Milestone 3 specification (from the HTML draft)

Single-player first; numbers are starting values for balancing later.

**Reports.** New report every 4 weeks (max 9 in the stack); each has weeks left; at 0 it expires
("the default happened"). Example reports (to keep and extend):
1. Kolm grain tax (Governor of Kolm province; 3 weeks): "The village of Kolm refuses to pay
   the grain tax. The villagers say there is no grain. Our statistics say there is a record
   harvest." Note: a clerk offers to "lose" the file for 80. Stamps: SEND TANKS (unrest +3 ·
   Leader pleased) / SEND A LETTER (nothing happens, slowly) / LOSE THE FILE (+80 ledger, trace).
2. Statue (Ministry of Statues, copy to all; 6 weeks): 2,000 for a statue of the Great Leader;
   the previous statue is of the previous Great Leader. APPROVED (suspicion −3) / MELT THE OLD
   ONE / REJECTED (suspicion +5).
3. Denunciation (an anonymous, very loyal citizen; 8 weeks): the Minister of Propaganda smiled
   during the anthem, not patriotically. FORWARD TO POLICE / KEEP IT (leverage) / BURN IT (favour).
4. Parade (Office of the Great Leader; 4 weeks): 300 tanks requested, the army has 212; note:
   cardboard tanks cost 5 each. CARDBOARD TANKS (+40, risky) / ALL 212 TANKS / A SMALLER PARADE
   (suspicion +5).
5. Rain (Ministry of Weather; 5 weeks): it rained during the Leader's speech; Weather blames
   artillery practice. ADMIT IT (suspicion +2) / BLAME THE CLOUDS (the clouds are arrested) /
   BLAME WEATHER.

**Risk meters.** Traces of corruption 0–10 (bribes +1 or +2). Leader's suspicion of you 0–100%.
Every 10 weeks, if traces ≥ 4, a 50% chance of an audit → labour camp 6 weeks. Suspicion ≥ 85 →
purged, labour camp 8 weeks. In the camp a third of the ledger is confiscated unless money was
moved abroad; afterwards suspicion resets to 30 and traces to 0.

**Management panels** (red = shady):
- Army (tanks 212, loyalty 64%, divisions in the capital 1 of 3, parade readiness 40%): move a
  division to the capital (coup +1, suspicion +12) · pay the officers yourself (−100, loyalty +8)
  · sell a tank for scrap (+80, trace) · rehearse the parade (suspicion −6, readiness +20).
- Secret Police (files 3, lines tapped, arrests, real mood 41%): tap the conspiracy line · open a
  file on a minister (enables blackmail) · lose a file for a fee (+120, trace) · report the real
  mood to the Leader (suspicion +8).
- Treasury (budget 5,400, inflation 3%): print money (+1,000, inflation +4%) · skim the budget
  (+200, two traces) · fund a palace wing (−1,500, suspicion −10) · cook the books (−50,
  traces −2).
- Propaganda (official mood 99.8%, election 146%, headline): headline "Record harvest!" ·
  headline "something true" (real mood +5, suspicion +10) · raise the election result
  (+30–90 points, suspicion −8) · paid article (+150, trace) · smear a minister.

**Drawer.** Coup plan: invite ministers; each brings power (Army 3 "tanks", Secret Police 3
"arrests", Treasury 2 "money", Propaganda 2 "public opinion"; Army also +1 per division in the
capital). Strength = own power + joined powers. Leader's defence = 4 + loyal (not joined)
ministers + round(suspicion / 20). Invite answers: 50% join (85% if they owe you), 12% of
joiners are secretly traitors, blackmailed ministers always join. Countdown 6 weeks, can be
called off. Result: strength + hidden mood bonus (0–2) > defence and no traitor → you become
Leader; otherwise labour camp 8 weeks. Dirty deals: bribe a minister (−150, they owe you) ·
blackmail (needs a file) · spread a rumour · tip off the Leader (+200, suspicion −20, kills the
plot) · hide traces (−100, traces −2) · move money abroad (10% fee, money safe).

**Wall chart overview.** Official figures (mood, election, harvest "record", headline); real
figures, "classified" unless your post may see them (real mood: Police and Leader; tanks: Army;
budget: Treasury; files and taps: Police; capital: Leader); you (post, ledger, traces,
suspicion); the cabinet (who owes you, files, coup status); the coup bar.

**Leader.** Capital +1 every 4 weeks. Audit 2 · Reshuffle 5 · Purge 9 · Loyalty oath 3;
repeating doubles the cost. The mirror gives +1 capital ("You look magnificent").

**Telephone lines (examples).** Cabinet line (public): "Budget meeting moved to Tuesday. Sorry,
to Leaderday." / "I am watching all of you. Lovingly." · a private line · an unknown number
("We need to talk. Not on this line.") · the "Birthday party" conspiracy group ("The cake needs
2 more ingredients."). Tapped lines sometimes show "· click · the line crackles ·".

## 7. After version 1 (ideas, not decided)

Recommended next after the core: the monthly newspaper written by Propaganda, absurd decrees,
and a history book at the end of a game. Others: national events on a news ticker, cabinet
meetings with show-trial votes, evidence as objects, escaping abroad, the Joy ministry.

## 8. Open questions

- The game's final name. Candidates discussed: Cabinet, 146%, Paper Throne, The Great Leader,
  Glorious Era, Coup d'Office, Ministry of Everything. The repository is "The_cabinet".
- Hosting for online play (decided at milestone 7).
