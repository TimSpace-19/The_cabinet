# Status — where we are

_Last updated: 29 November 2026_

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
- **Visual pass** (b5bb5b9): sharp pixel text (`src/ui/pixelText.ts`), muted palette (18 colours, 22 since the skin colours),
  every object redrawn with bevelled panels, paper grain and hatching.
- The first clickable HTML draft (`draft/index.html`) shows the intended behaviour of every
  object; milestone 3 rebuilt it in the real game.
- **Milestone 3** (c885677): the single-player desk.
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

- **Milestone 4** (793d16e): server and lobby.
  - `packages/shared`: posts, merged ministries (`force`, `wealth`), `ministriesFor(players)`,
    portrait parts (`LOOK_PARTS`, `cleanLook`), room messages and `RoomView`.
  - `apps/server`: Node + `@colyseus/core` 0.18 + `@colyseus/ws-transport` (not the `colyseus`
    bundle: it pulls a git dependency that pnpm's supply-chain check blocks). `CabinetRoom`:
    4-letter codes, host (passes on if the host leaves), nation and length (host only),
    portraits, 3-5 players, draw, lock after the draw, seat kept 60 s after a dropped
    connection, development-only test players. Port 2567 (`CABINET_PORT` to change it).
  - Client: `src/net.ts` (connection, reconnect token per browser tab), `LobbyScene` (forms
    146-A apply, 146-B cabinet, 146-C portrait; draw animation; invite link `?room=CODE`).
    The lobby is the start screen; `?desk` opens the single-player desk.
  - `Game` now takes real players: `configure(setup, fresh)` with names, roles and looks;
    merged ministries run both machines (crowded desk, layout A). Portraits and the mirror
    show the current Leader's own face (`src/art/leader.ts`, `drawLeader`).
  - Tested in two browser tabs plus test players: create, join by link, host-only changes,
    portrait, draw (5 players), each desk with its real post, reload mid-game returns to the
    desk, 3-player Force desk.

## Decisions the user made

- Visual reference is Papers, Please (crisp pixel fonts, readable documents, outlines,
  muted colours), without copying it. Desk **layout stays as it is**.
- Font: **Jersey 10 at 20 px** everywhere, always via `pixelText`/`label` (never Phaser text).
  Body and labels +1 pixel letter spacing, headings and stamps +3. Size 40 only for posters.
- Palette: the muted 18 colours in `src/art/palette.ts` (approved), plus four skin colours (29 Nov).
- Reports: **click to open, then click a stamp**, with a stamp animation (stamp comes down,
  screen shakes, crooked ink mark). No drag and drop.
- Panel styles (chosen on a test screen, 28 Nov): **reports = style C** (paper on the desk,
  rubber stamps beside it); **every other panel = style A** (big sheet over a dimmed desk).
- Milestone 3 follows the draft's rules only; the extra ideas (quick phone buttons, Leader
  fatigue) wait until multiplayer shows whether they are needed.
- Work style: whenever something is unclear, ask the user instead of guessing.
- Lobby look (test screen, 28 Nov): **A, registration forms on the desk**.
- Merged desks (test screen): **A, crowded desk** with both machines, the second on top.
- Portrait: **the bigger set** (cap, hair, moustache/beard, glasses, uniform, sash, medals),
  approved on the `?portraits` test screen.
- Ask the user before building something new or choosing between options; show options
  on a test screen when it is visual.
- Commit only when the user says so. GitHub: github.com/TimSpace-19/The_cabinet (remote
  `origin`); the user pushes with GitHub Desktop.
- The name is still open ("Cabinet" / "The Cabinet" is the working title).

## Milestone 5, real multiplayer rules (done 29 Nov)

What was built:
- **Rules engine in `packages/shared/src/rules`**: `world.ts` (`World`: every player's
  secrets, ministries, phone lines, coups, the weekly `tick`, `act`, `viewFor`), `actions.ts`
  (management actions, dirty deals and Leader orders, now aimed at real players), `content.ts`
  (reports, small talk), `view.ts` (`PlayerView`: what one player may see; `GameAction`),
  `bots.ts` (test players stamp, work, chat, plot, answer invitations, betray; a bot Leader
  audits and purges).
- **Server**: `CabinetRoom` creates a `World` at the draw, ticks it every `WEEK_MS`, lets the
  test players act, and sends every player their own `game` view plus `notice` toasts.
- **Client**: `src/game/game.ts` is now only your view plus `act`; `?desk` runs a `World` in
  the tab with four test players (same rules, no server). Panels read the view: phone with
  real lines, invitations (JOIN / REFUSE / PRETEND / REPORT) and the police tap line;
  minister buttons for targeted actions; the Leader's capital panel shows every minister's
  suspicion and aims audit, reshuffle (pick two), purge (1 or 2 months) and the oath.
  Host-only PAUSE ("the nation is on holiday"), labour camp screen, end-of-era results with
  scores and secrets.
- Panels never redraw while the mouse button is down (a redraw mid-click lost the click).
- Tested: a whole 6-year era of test players in a headless simulation; two browser tabs
  (private chat, Leader's panel); offline desk (invitation, joining, pause, camp, results);
  a scripted two-player run through the real server (secrets stay private, pretend shows
  as "joins").

Rules as agreed (28 Nov): the server is the referee; the Leader sees every minister's
suspicion; invitations are JOIN / REFUSE / PRETEND / REPORT and the tip-off deal stays; the
host can pause; audit 2 (4+ traces: camp, a third of the ledger to the Leader), reshuffle 5,
purge 9 (2 months +3), oath 3 (+2 defence, 8 weeks); repeating an order within 12 weeks
doubles it; score = ledger + 50 per week as Leader. Also new: a bribe hands the money to the
minister bribed; "Smear" raises the target's suspicion; the police tap one minister and
hear their private lines and parties (speakers sometimes hear a click).

## Milestone 6, the living desk and sound (done 29 Nov)

What was built:
- `src/art/window.ts`: the window scene (dawn, day, dusk, night; rain, snow; the square with
  the Leader's statue, bread queue, parade, tanks), painted once per state and cached.
- `src/scenes/living.ts` (`LivingDesk`): keeps the window current (a day per game month,
  gliding between weeks), gold pen and cigar box (ledger 1,000 / 3,000), lamp flicker and a
  watcher's shadow (suspicion 60%+), coffee cup that ripples during your coup countdown,
  papers spilling (traces 4+ / 7+), new reports sliding onto the stack, phone rattling and
  ringing, a click when a tapped line crackles.
- The world keeps the latest front page (`news`: coup or failed plot); `src/ui/newspaper.ts`
  spins "THE DAILY TRUTH" onto every desk once (remembered per tab), with the face of the
  player concerned (crossed out after a failed plot).
- Reports type out letter by letter the first time they are opened.
- `src/ui/sound.ts`: recorded CC0 sounds from BigSoundBank in `public/sounds` (sources in
  `public/sounds/SOURCES.md`; downloaded with the user's OK): stamp, typewriter, phone ring,
  line click, paper, siren (coups), bugle (new Leader). One setting in the bottom bar:
  SOUND 100% / 50% / OFF, kept per browser.
- Test screen `?living`: the desk with keys for time, month, square, riches, suspicion,
  coup, traces, and a 3x window preview (V).
- Square facts are public in every view (`square`), even when the numbers behind them are
  classified.

## Before the playtest (29 Nov, done)

The user asked for an overall review; of the proposals (A limits, B briefing, C new reports,
D radio news ticker, E working decrees, F camp petitions, G endgame warnings) they chose
**A and B** for now. C-G stay on the list.
- **A, limits against click-spamming**: every ministry action and dirty deal waits before
  it can be used again (1 week; money makers 3; some 2; tip-off 4); the mirror pays once a
  month. A refused action (`w.refuse(...)`) does not use up its turn. Panels grey out
  waiting actions with "AGAIN IN N WEEKS"; the view carries `waits`.
- **B, explaining the game**: sealed orders per role (`src/game/briefing.ts`, opened by
  itself on the first day in each office, and again from the nameplate); lobby form 146-0
  "Rules of the State" behind a HOW TO PLAY tag.

## End of the era (G, 29 Nov, done)

- Banners as the era runs out: ONE YEAR LEFT, THREE MONTHS LEFT, THE FINAL MONTH, THE LAST
  WEEK (once each per tab; after a reload only the latest one passed).
- In the last year the clock in the top bar turns red and counts the weeks left.
- "Score so far" (ledger + 50 per week ruled) on the wall chart and, for anyone who has
  ruled, in the ledger. Only your own score: ranks would give away others' secret ledgers.
- Still open from the review: D radio news ticker, E decrees, F camp petitions.

## New reports (C, 29 Nov, done; branch `reports-v2`, not committed yet)

Design: `docs/superpowers/specs/2026-11-29-reports-design.md`; plan:
`docs/superpowers/plans/2026-11-29-reports.md`. The user wanted reports that never feel like
click-click-click, are funny (satire per desk), sometimes really matter (a little), tell
small stories (follow-ups) and connect players (cards sent between desks).
- **Cards are data** in `packages/shared/src/rules/reports/`: one file per desk, `shared.ts`,
  and `extra.ts` (follow-ups and sent cards). 242 drawable cards (about 41 per desk, 34
  shared) plus 45 extra. The user read and approved every batch (lists in `docs/reports/`,
  made by `pnpm --filter @cabinet/shared exec tsx scripts/listCards.ts <desk>`).
- **Effects** (small, checked by `checkCards`): money (in leaves a trace), suspicion,
  traces, nation numbers (tanks, army loyalty, parade, inflation, budget, real mood),
  `backing` (your coup strength, -2..+2), `guard` (Leader's defence, 0..2), `on` (another
  post's holder: suspicion, file, owes), `followup`, `send` (to another desk at once) and
  `share` (money for the sender). Backing and guard reset after any coup and in the camp.
- **Decks**: each player draws from a personal shuffled deck (their desk + shared, about 75
  cards); a card returns only after all others. A shared card about your own post never
  reaches you. No card more than twice even in a 10-year era (tested).
- **Expiry** applies the card's "do nothing" stamp and says what happened.
- **Text**: placeholders `{leader}` `{army}`... become names, or "you" for their holder;
  the effect line under each stamp is written from the data and hides numbers your post
  cannot see. Stamp tags split labels evenly; the checker refuses lines too wide.
- **Test screen** `?reports`: click the stack; N/B page, D changes deck.
- **Tests**: `pnpm --filter @cabinet/shared test` (node:test via tsx): card checks, text,
  world rules, follow-ups and sends, 10-year bot simulations. Also checked through the real
  server: a Leader's order reached the Treasury player at once and the shared deal paid both.

Decisions (29 Nov): desks of 40+ cards, at most 2 repeats per era; follow-ups **and**
cards between players (no waiting for the sender); effects small; Leader and shared cards
never use suspicion or coup support (they do nothing for the Leader); Police cards never
name the Army and Propaganda cards never name the Treasury (merged desks with 3-4 players).

## Decrees (E, 29 Nov, done; branch `decrees`, not committed yet)

Design: `docs/superpowers/specs/2026-11-29-decrees-design.md`; plan:
`docs/superpowers/plans/2026-11-29-decrees.md`. Decrees are **text only, for fun** (no rule effect).
- The golden decree book opens THE BOOK OF DECREES (`decreePanel` in `src/ui/panels.ts`): the
  Leader types a title (capitals, 40 letters), Enter or SIGN; up to 3 per half year, a fourth
  pushes the oldest off; CROSS OUT removes one.
- Every 26 weeks, half a year (`DECREE_WEEKS`), the world prints THE DAILY TRUTH for everyone
  (look **B, columns**, chosen on the `?decrees` test screen): red band "BY ORDER OF THE GREAT
  LEADER <NAME>", one column per decree. No decrees: "THE GREAT LEADER HAS NOTHING TO ADD. ALL
  IS WELL." A coup throws away unprinted decrees. The results screen lists DECREES OF THE ERA.
- The view's single `news` became `papers` (last 3): a coup paper and the decrees paper in
  the same week both arrive, coup first. A coup paper interrupts at once; the decrees paper
  waits until no panel is open. It rustles (paper sound) and stays 12 s.
- Fixed in passing: Phaser re-delivers earlier keys when several arrive within one frame
  (fast typing, a stutter, or a hidden tab), which typed letters twice in the phone too;
  `onceEach()` in `panels.ts` lets each key event through once.
- Tests: `packages/shared/test/decrees.test.ts` (12). `.claude/launch.json` has an extra entry
  `client-5174` for when another session's dev server holds port 5173.
- The user first chose every quarter, then **every half year** once it was clear a quarter is
  only about 65 s of real time (a week is 5 s): now about 2 min 10 s, 12 papers in a 6-year era.

Small additions (29 Nov, same branch):
- The decree book on the Leader's desk shows their newest decree (waiting, or last printed);
  a long one ends in "...".
- Ministers stamp APPLAUD or GRUMBLE under the newest decrees paper (once per paper; the
  Leader gets a notice naming who). The next paper prints "APPLAUSE n · GRUMBLES n" in red at
  the foot. No rule effect. Test players react too.
- Decree reports: when a paper prints real decrees, each minister has a 40% chance of a card
  about carrying one out (`reports/decree.ts`, 2 per ministry, `only: 'decree'`, placeholder
  `{decree}`). The user read and approved the 8 cards (29 Nov). `?reports` has a DECREES group.
- `?decrees` test screen keys are now Q E R (1-3 decrees), N (none), W (long titles).

## Coup stakes (second review, 29 Nov, done; not committed yet)

Spec: `docs/superpowers/specs/2026-11-29-coup-stakes-design.md`. The second overall review
found that joining a coup paid nothing, many numbers changed no rule and calming down was a
free routine. The user chose:
- **Loot the palace:** a successful coup takes all the old Leader's money at home and 25% of
  what is abroad; the real joiners split it, or the new Leader takes it all if nobody joined.
- **Money abroad is an amount** (`abroad` in the view): moving protects what is at home now
  (10% fee each time); later earnings are at home again. The camp takes a third of home money.
- **Pretenders stay hidden:** the coup bar counts them like joiners. One pretender still ruins
  a coup (kept on purpose: choose your friends well).
- **Numbers matter:** real mood sets the hidden coup bonus (+2 at 30% or less, +1 up to 55%);
  army loyalty gives the Army -1 (under 40%) or +1 (80%+); inflation 15%+ lowers real mood by 2
  every 4 weeks; blackmailed ministers can only JOIN or PRETEND; refusing or reporting someone
  you owe pays them 150. Any answer settles the favour.
- **Calm-down buttons fade:** parade, election, palace wing, cook the books, hide traces halve
  for each use within 12 weeks (6, 3, 2, 1, 0).
- Tests: `packages/shared/test/stakes.test.ts` (9).
- The **medal mechanic** was built later (see Medals below).
  Not chosen: Leader buttons to raise or lower suspicion directly.

## Swiss bank account (29 Nov, done; not committed yet)

The user asked to rework money abroad, taking Tropico 6's Swiss bank account as the reference.
They chose two pots and every proposed idea except fleeing abroad:
- **Two pots** (`cash`, `swiss` in `PlayerState` and the view; `ledger`/`abroad` are gone).
  Earnings go to the safe; spending needs cash (cards may leave a debt). WIRE ALL CASH TO
  ZURICH (-10%) or BRING HOME 100/300/ALL (free); either way it arrives next week, one wire a
  week (`{ t: 'wire' }`). Camp takes a third of the cash; a palace loot takes all the cash and
  25% of the Swiss account.
- **Weekly skim** (`{ t: 'skim' }`, `SKIM_LEVELS`): QUIET +15/week (a trace every 4 weeks),
  GREEDY +40/week (a trace every 2 weeks, and every 4 weeks the ministry suffers: army loyalty
  -3, real mood -2, inflation +1, official mood -0.5). Paid from the state budget; the
  Treasury meter LEAKS shows the weekly total. The Leader's skim lowers real mood instead of
  leaving traces. The camp and a fall from power reset the skim to OFF.
- **Wires are seen**: 200+ goes into the Treasury's BANK WIRES line (sender unknown) with a
  notice; a police tap on the sender names them.
- **FREEZE AN ACCOUNT** (Leader order, 6 capital): 3+ traces → 20% of their Swiss account to
  the Leader's, frozen 12 weeks; otherwise "no grounds" and the target is warned.
- **Score** = Swiss account + min(0, cash) + 50 per week as Leader (`scoreOf`); wires on the
  way land before the count.
- **Statement**: the drawer's third tab is now SWISS ACCOUNT (BANQUE DES ALPES, numbered
  account), and a statement notice arrives every 4 weeks. The desk book reads SWISS.
- Tests: `packages/shared/test/swiss.test.ts` (9). Numbers are first guesses for the playtest.

## Medals (29 Nov, done; not committed yet)

The user wanted the Leader to spend political capital on named medals, the bonus growing with
the capital spent. They chose: medals **bind the minister to the Leader**, **three ranks**,
**this era only**, **announced to everyone**.
- The medal board on the Leader's desk opens THE MEDAL BOARD (`medalPanel`): type a name
  (32 letters; empty: a ready-made one from `MEDAL_NAMES`), pick BRONZE (2 capital, +1
  defence), SILVER (4, +2) or GOLD (7, +3), click a minister (`{ t: 'medal' }`).
- A decorated minister who stays loyal adds the rank to the Leader's defence against every
  coup (`coupNumbers`). One medal each; a smaller one than the one worn is refused.
- Joining a coup keeps it secret until the day: then the medal is torn off in public. The
  camp strips medals; a new Leader voids all the old regime's medals. Lost medals go into the
  secrets of the era.
- Everyone sees medals (`medals` in the view): the cabinet line, a notice, the wall chart
  ("silver medal"); a decorated minister sees "Your medal" there.
- The bot Leader sometimes gives a bronze to the least suspicious minister.
- Tests: `packages/shared/test/medals.test.ts` (6).

Next: milestone 7, playtest with friends (or more fixes from the third review). Ask before starting.

Agreed with the user (29 Nov):
- Window: dawn, day, dusk and night, **one full day per game month** (about 22 s); seasons
  and weather from the calendar; the square shows the Leader's statue, bread queues (high
  inflation), parades (high parade readiness) and tanks (divisions in the capital, after a
  coup).
- Desk reacts: gold pen and cigar box when rich, flickering lamp and a shadow at the window
  under high suspicion, rippling coffee during your coup countdown, papers spilling with
  many traces. A "COUP!" newspaper splash for everyone; portraits and statue change.
- Small animations: phone shakes with unread messages, new reports slide in, report text
  types out the first time.
- Sound: **free recorded CC0 sounds** (ask the user before each download, naming file,
  source and size), mute and volume. **Music: stings only** (anthem sting for a new Leader,
  a coup sting), no background loop.
- Visuals get a test screen with controls before they are final.

## Online with Render (29 Nov; not committed yet)

- The server also sends out the built page (`apps/server/src/servePage.ts`, from
  `apps/client/dist`), so the game runs at one address. Port: `CABINET_PORT`, else `PORT`
  (Render sets it), else 2567.
- `net.ts`: in development the client connects to `hostname:2567`; in a built page to its own
  address (`VITE_SERVER_URL` still overrides both).
- Root `npm start` runs the server with `NODE_ENV=production` (no test players).
  `render.yaml` is the Render blueprint (free plan, Node 24, pnpm 12.8.1 via npx).
  `.claude/launch.json` has an "online" entry (port 3000) to test the built version.
- Tested locally: built page served on port 3000, a cabinet created through the lobby.
  Not yet tried on Render itself; deploy steps are in README.md.

## Fill the window, icon, search engines (29 Nov; not committed yet)

- Live at https://cabinet-bvix.onrender.com (Render, free plan).
- The game now **fills the window** (non-whole zoom in `src/main.ts`), chosen by the user
  over whole-number steps, to lose the black border.
- **Icon: the red rubber stamp** (picked from four on a test screen: stamp, seal, Leader,
  dossier). Drawn in `src/art/icon.ts` (32×32); `pnpm icons` writes favicon.ico, PNGs and
  home-screen icons into `apps/client/public` (`scripts/icons.ts`, run with the server's tsx).
- Search engines: title, description, canonical address, link previews (Open Graph), game
  details (schema.org), a hidden text about the game for crawlers, `manifest.webmanifest`,
  `robots.txt`, `sitemap.xml`. All carry the Render address; change them if it moves.
- Still to do by the user: Google Search Console (add the address, verify, send the sitemap).

## Skin colour for the Leader (29 Nov)

- New portrait part **SKIN** (first row of form 146-C): light, medium, brown, dark
  (the old charcoal silhouette was tried as a fifth choice and removed). Four new palette colours `skinLight`, `skinMid`,
  `skinBrown`, `skinDark` (set B on a test screen, chosen over palette-only colours).
- Faces now have **eyes** and a nose shadow (the user chose eyes); glasses cover the eyes.
- New players start with `medium`; RANDOM FACE also picks a skin.

## Coup incentives and the Leader's paranoia (third review, 29 Nov; not committed yet)

Spec: `docs/superpowers/specs/2026-11-29-coup-incentives-design.md`; plan:
`docs/superpowers/plans/2026-11-29-coup-incentives.md`. The third review asked "what is
boring"; it found nine points, ranked worst first. The user chose to fix the first two now:
- **Pretenders change sides** instead of sinking the coup: their coup power goes to the
  Leader's defence (the plotter still sees them as joiners). A failed coup pays **every**
  pretender +200 and suspicion -20; a successful one pays them nothing, and the new Leader is
  told privately who pretended.
- **Comrades of the revolution**: real joiners of a winning coup earn **25 a week**
  (`SCORE_PER_WEEK_AS_COMRADE`, in `scoreOf`) while that Leader rules, not in the camp; it
  ends when the Leader falls. Shown in the wall chart (YOU) and the results.
- **The Leader sees words, not numbers**: CALM (<40) / NERVOUS (40-69) / SHIFTY (70+) from
  suspicion plus a hidden ±15 (`SUSPICION_NOISE`, `readingOf`), redrawn every 4 weeks and on
  return from the camp. Capital panel ("INFORMANTS SAY"), wall chart cabinet list. Ministers
  still see their own exact suspicion; test players still use the true numbers.
- Texts updated: invitation buttons, sealed orders, lobby rules, results line.
- Deck fix found by the 10-year simulation: with more successful coups, a player could return
  to an old deck holding shared cards seen elsewhere (a card 3 times). `draw` now takes the
  least-seen card left in the deck.
- Tests: `packages/shared/test/incentives.test.ts` (10); 216 in all pass.
- Still open from the third review (3, 4 and 6 are done below): the deck used up in one game (5), the idle
  Leader (7), no public moment (8), small pacing points (9).

## The labour camp mine (third review point 3, 29 Nov; not committed yet)

Spec: `docs/superpowers/specs/2026-11-29-labour-camp-mine-design.md`; plan:
`docs/superpowers/plans/2026-11-29-labour-camp-mine.md`. The user's idea: instead of a
countdown, dig your way out of a mine.
- **Sentences** (`CAMP_SENTENCES`): short = 50 ore or 24 weeks (2 min), harsh = 80 ore or
  48 weeks (4 min), whichever comes first. Short: both audits and the 1-month purge; harsh:
  the 2-month purge, the 85% purge, a failed coup. `sendToCamp(p, reason, sentence, weeks?)`.
- **Digging**: Space or a click; 4 hits per ore (`HITS_PER_ORE`), a swing takes 300 ms
  (`SWING_MS`), so 50 ore take at least a minute. The client counts hits and sends
  `{ t: 'dig' }` per ore; the last ore releases at once ("You dug your way out" / "The guards
  forgot you were there"). No anti-cheat (the user's call). Not counted while paused.
  Space is read from the browser's own key event (Phaser's queue dropped quick presses).
- **Look A, tunnel** (chosen on `?mine` over a propaganda poster), then made more mine-like
  after a reference the user sent: cobbled walls, timber with bolts and braces, flickering
  torches, lantern, barrels, a crate of ore, tools, rails, an ore cart that fills up, a
  quota board, foreman lines on a loudspeaker (`src/art/mine.ts`, `src/ui/mine.ts`).
  Then, at the user's wish, the prisoner digs **into the tunnel's own rock face** on the
  right (layered rock with ore veins and rubble), not a pile of stones: a notch is cut into
  the face in 4 steps as the quota fills (the back wall shows through), cracks start at its
  bottom and the prisoner steps in after it. Mine No. 1620. Each hit plays the stamp sound for now (a real
  pickaxe sound would need a CC0 download: ask first).
- Test screen `?mine`: H short/harsh, R again. Test players dig 0-4 ore a week.
- Tests: `packages/shared/test/mine.test.ts` (7); 244 in all pass. Checked in the browser:
  `?mine` (12 ore from 48 presses; mashing capped by the swing) and the real camp in `?desk`
  (ore counted by the world, released at the quota). The browser pane was hidden, so pacing
  was checked by stepping the game loop by hand.

## Numbers that matter (third review point 4, 29 Nov; not committed yet)

Spec: `docs/superpowers/specs/2026-11-29-numbers-matter-design.md`. Every panel number now
matters a little or is gone (the user chose the mix):
- **Tanks**: under 150 (`TANKS_NEEDED`) the Army brings 1 less to a coup. "Sell tanks for
  scrap" now sells 10 (+80, a trace).
- **Parade**: at 80%+ (`PARADE_HIDES`) the Leader hears no "party" rumours; it fades 2% a
  week.
- **Official mood**: at 99%+ (`MOOD_PAYS`) the Leader gets 1 extra capital every 8 weeks; it
  slips 0.1 a week; "Record harvest!" adds 0.5.
- **Election = legitimacy** (`legitimacy()`): +1 defence per full 100% above 100, at most +2;
  a coup resets it to 100% (was +40).
- **Headline** stays a joke. **Removed**: ARRESTS, PRINTED, TAPPED counters; the Secret
  Police "brings files".
- Texts: Army and Propaganda hints and effect lines, the capital panel, the Leader's sealed
  orders. Checked in the browser; all fit.
- Tests: `packages/shared/test/numbers.test.ts` (8); 273 in all pass.
- Noticed, not changed: in the capital panel the FREEZE row's text runs under the MAX button.

## Skim at risk (third review point 6, 29 Nov; not committed yet)

The skim paid forever once set: GREEDY is about 12,000 over a 6-year era, and getting caught
only cost cash at home. The user chose **getting caught costs Zurich**, amounts kept (15 / 40).
- `skimmed` (PlayerState and view): what a minister skimmed since their last audit. The
  Leader's own skim is never counted.
- An **audit that catches** (4+ traces) or a **FREEZE** takes it back out of the Swiss account
  (at most what is there) into the Leader's (`clawBack`); a freeze then takes 20% of the rest.
  A **clean audit** resets the count (books closed). A purge is no audit: the count stays.
- The camp text and the era's secrets say how much was taken back. The Swiss tab shows
  "AUDIT TAKES BACK n" beside the skim buttons; the minister's sealed orders mention it.
- Tests: `packages/shared/test/skim.test.ts` (7). Checked in `?desk`: the tab, the orders
  and an audit (1,360 back to the Leader, camp text).

## Setup on the Windows PC (28 Nov 2026)

- Node 26 LTS (winget) and pnpm 12.8.1 (`npm i -g`). Windows PowerShell blocks `pnpm.ps1`
  (execution policy), so use **`pnpm.cmd dev`** in PowerShell, or plain `pnpm` in cmd/Git Bash.
- The desktop app's browser pane reads `.claude/launch.json` from the folder **above** the
  repository (`Cabinet/.claude/launch.json`); that copy starts `pnpm.cmd dev` in The_cabinet.

## Known issues and technical debt

- The browser console in the preview pane sometimes shows an old "reading 'resolution'"
  error from an earlier reload; a fresh load and switching desks show no errors.
- Editing `packages/shared` restarts the dev server, which ends any running room.
- A room lives only in the server's memory: restarting the server ends every game.
- Background browser tabs pause the draw animation until they are shown again.
- Leader orders (audit, purge...) only show a message; they hit real players in milestone 5.
- Typed chat only takes characters the font has (Latin); other keyboards fall back to a
  system font for now.
- Reports: the old ReportCard/REPORTS in `content.ts` are gone; cards live in
  `rules/reports/`. The `?reports` screen addresses every card to the Army minister.
- `src/scenes/FontTestScene.ts` (`?fonts`, `?fonts=doc`) is a tool for choosing fonts; it can
  be deleted once nobody needs it.
