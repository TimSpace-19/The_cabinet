# Cabinet — game design

A 2D online party game for 3–10 friends: dark satire with absurd humour. An unstable
dictatorship where one player is the Great Leader and everyone else is a minister trying to
overthrow them. Inspired by the desk-and-paperwork feel of Papers, Please and the paranoia
of Beholder, without copying either.

## Goal and scoring

- One player rules as the **Great Leader**; the others are **ministers**.
- Ministers plot **coups**. A successful coup makes the instigator the new Leader; the old
  Leader becomes a minister and can plot their way back.
- Everyone has **two pots**: **cash in the safe** at home (all earnings land here, all
  spending comes from here) and a **Swiss bank account** (safe from the camp; only a quarter
  is lost when a Leader's palace is looted). Wires take a week either way; sending to Zurich
  costs 10%. A weekly **skim** (OFF / QUIET / GREEDY) pays straight into the Swiss account.
- **Final score = Swiss account (minus any debt at home) + weeks as Leader × a fixed amount.**
  Cash left in the safe counts for nothing. Power and money compete:
  money is also what you spend to buy support for a coup.

## Lobby

- Room code; players join from the browser.
- **Name of the nation:** free text, or pick a suggestion (People's Republic of Kolmia,
  Glorious Empire of Vostrania, …). Shown on every desk, poster and report.
- **Leader portrait:** each player customises the face that appears on every portrait when
  they rule (cap, moustache, sunglasses, medals).
- **Length of the glorious era:** Short 3 years (~13 min), Normal 6 years (~26 min),
  Long 10 years (~43 min).
- **Draw the Great Leader:** random first Leader; ministries are assigned at random.

## Time

- Real time: **1 game week = 5 seconds.** The game ends when the chosen era runs out.
- Reports arrive continuously and expire; an expired report takes its default outcome.
- No day/night phases: plotting happens in chat while the clock runs.

## Ministries by player count (maximum 10)

| Players | Ministries besides the Leader |
|---|---|
| 3 | Force (Army + Secret Police), Wealth (Treasury + Propaganda) |
| 4 | Army, Secret Police, Wealth |
| 5 | Army, Secret Police, Treasury, Propaganda |
| 6 | + Foreign Affairs |
| 7 | + Justice |
| 8 | + Communications |
| 9 | + Science and Education |
| 10 | + Space Programme |
| later update | + Joy |

Merged ministries share one crowded desk with both objects.

Each ministry has **one object on its desk that runs it** and brings a different power to a coup:

| Ministry | Object | Manages | Coup power |
|---|---|---|---|
| Army | Map with toy tanks | Divisions, officers' loyalty, parade | Tanks (strongest; more with divisions in the capital) |
| Secret Police | Tape recorder and headphones | Tapping chats, files on ministers, the real mood | Arrests, and sees the most |
| Treasury | Money printing press | Budget, inflation, skimming | Money |
| Propaganda | Typewriter | Headlines, election result, smears; also the official photo with the Leader | Public opinion |
| Foreign Affairs | Globe | Foreign recognition of a new Leader, embassy escape, foreign bribes | Recognition |
| Justice | Gavel and pre-written verdicts | Show trials, labour camp sentences and trains | Verdicts |
| Communications | Switchboard | Who calls whom, cutting lines | Silence |
| Science and Education | Blackboard | Inventions handed out as favours, textbooks | Gadgets |
| Space Programme | Model rocket | A budget nobody audits | Hidden money |
| Joy (later) | Applause meter | Celebrations; a parade hides a coup | Cover |

## The desk

Everything is an object; there are no classic menus.

- **Report stack:** reports with a countdown; open one and choose a **stamp**. Stamps land
  slightly crooked. Many reports carry a bribe.
- **Telephone:** in-game chat: the cabinet line (public), private lines, conspiracy groups.
  Voice runs outside the game on Discord.
- **Ministry object:** that ministry's management panel.
- **Drawer and Swiss account:** coup plan, dirty deals (bribe, blackmail, rumours, betraying
  the plotters, hiding traces), and the Swiss account statement (wires, skim, history).
- **Wall chart "State of the Nation":** every number in one place: official figures,
  real figures (classified unless your post may see them), you, the cabinet, the coup.
- **Portrait of the Leader** on the wall: the current Leader's face.

The **Leader's desk** is gold: a mirror instead of the portrait, a board of 40 medals,
the golden decree book, a golden phone and the **political capital** seal.

- **Medal board** (Leader): pin a named medal on a minister for political capital (bronze 2,
  silver 4, gold 7). While they stay loyal it adds +1/+2/+3 to the Leader's coup defence;
  joining a coup tears it off in public. Medals last until the camp or a new Leader.

## Corruption and risk

- Shady actions bring money or power but leave **traces of corruption**. An audit that finds
  enough traces sends you to the labour camp and confiscates a third of the cash in your
  safe (the Swiss account is safe). With 3+ traces the Leader can FREEZE your Swiss account:
  20% goes to the Leader and no wires for 12 weeks.
- Big wires (200+) show up in the Treasury's bank report without a name; a police tap on the
  sender reveals who.
- The **Leader's suspicion of you** rises with suspicious moves (tanks in the capital, honest
  headlines). At 85% you are purged.

## The Leader

- Spends **political capital** (Democracy-4-style) on audits, reshuffles, purges and loyalty
  oaths. Capital builds up over time. Repeating an order soon doubles its price (paranoia tax).
- Labour camp: 1 or 2 months' worth of weeks; the harsher sentence costs the Leader more.
- Confiscated money goes to the Leader personally. Audit results are private: announce them,
  keep them as blackmail, or invent an accusation.

## Coups

1. A minister opens a coup plan and invites others (in the conspiracy chat).
2. Each supporter brings their ministry's power; money can buy missing support.
3. A countdown runs (6 weeks ≈ 30 seconds). The Leader may get warnings and can strike first.
4. **Coup strength** (supporters' power + a hidden bonus from the real mood) vs **the Leader's
   defence** (loyal ministers, palace guard, suspicion).
5. Success: the instigator becomes Leader. Failure: plotters go to the labour camp.
   A supporter who said yes may secretly be a traitor.

## Tone

- **Serious mechanics, absurd text.** Purges and betrayal work for real; the jokes live in the
  documents ("the clouds are arrested", the election result of 146% that only ever goes up).
- References: The Dictator (Sacha Baron Cohen), North Korea, the Central African Empire.
  The country and all people are fictional; no real names.

## Visual style

- **Pixel art at 640×360**, scaled up with sharp pixels. One fixed, muted palette of 18 colours
  (greys, dusty wood and paper, faded rose, plum, steel and olive for documents; red, velvet
  and gold kept strong for the regime).
- **One pixel font, Jersey 10 at 20 px, always sharp** (no smoothing): body text and labels with
  +1 pixel between letters, headings and stamp marks with +3.
- **Cold War noir** offices for ministers (grey-green walls, brown desks, lamp light,
  vignette) vs **dictator kitsch** for the Leader (velvet red and gold).
- Characters are silhouettes: faces dark, only caps, moustaches and medals visible.
- Constructivist propaganda posters; typewriter and stencil fonts.
- **The desk reflects your situation:** riches add a gold pen and a cigar box; suspicion makes
  the lamp flicker and puts a shadow at the window; a coup countdown makes the coffee ripple;
  traces spill papers over the edge.
- **The window shows the world:** day and night, weather, the square (parades, statues,
  bread queues, tanks after a coup).
- **A coup changes everything:** new portraits on every desk, statues melted, posters replaced.
- Small physical animations (stamp shake, sliding papers, ringing phone, letter-by-letter
  typewriter) and sound (stamp, typewriter, phone, the click of a tapped line).

## Ideas for after the core works

Morning newspaper written by Propaganda, absurd decrees, national events on a news ticker,
cabinet meetings with show-trial votes, a history book at the end, evidence as objects,
escaping abroad, the Joy ministry. Newspaper, decrees and history book are the first
candidates (see PLAN-V1.md, milestone 8).
