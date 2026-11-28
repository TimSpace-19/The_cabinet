# Cabinet — plan for version 1

Goal: a first playable online version for 3–5 friends in the browser, with pixel art, built
step by step. The clickable HTML draft (`draft/index.html`) is the reference for layout and
behaviour; DESIGN.md holds the rules.

## Technology

- **Client:** TypeScript + **Phaser 4** (2D engine: pixel art, animation, sound), built with **Vite**.
  Rendered at 640×360 and scaled up with sharp pixels.
- **Server:** Node + **Colyseus** (multiplayer rooms for TypeScript). The server owns all game
  state and sends each player only what they may see (hidden roles, ledgers, classified numbers).
- **Art:** pixel art made in code from one 16-colour palette, so the whole game looks
  consistent. Free (CC0) pixel fonts or sound effects only where they fit; every sprite can
  later be swapped for a hand-drawn one without code changes.
- **Hosting** for playing with friends over the internet: decided at milestone 7.

## Milestones

Each milestone ends with something you can open and try.

1. **Project setup:** Vite + Phaser + TypeScript, 640×360 pixel scaling, the palette, pixel
   fonts, folder layout, git. Result: an empty desk scene in the browser.
2. **Pixel-art desk:** the minister's desk and the Leader's golden desk as pixel art, with the
   wall (poster, portrait, wall chart, window), lamp light and vignette; the four ministry
   objects (map, tape recorder, press, typewriter). Hover and click on objects.
3. **Desk interactions (single player):** report stack and stamping, telephone chat, ministry
   management panels, the drawer (coup plan, dirty deals, ledger), the wall chart, the clock
   (1 week = 5 s). Same behaviour as the draft, in the real engine.
4. **Server and lobby:** Colyseus server, room codes, nation name, game length, Leader
   portrait customisation, drawing the Leader, assigning ministries for 3–5 players
   (merged ministries for 3–4).
5. **Real multiplayer rules:** server-side clock and report deck; chat between real players;
   traces and suspicion; the Leader's capital actions hitting real players; real coup
   invitations, countdown and resolution; labour camp; end of game and final scores.
6. **The living desk and sound:** window with day and night, weather and the square; the desk
   reacting to riches, suspicion, coup countdowns and traces; portraits changing after a coup;
   small animations; sound effects.
7. **Playtest with friends:** host the server, play a few games, fix balance (coup strength,
   suspicion, capital costs) and bugs.
8. **First content update (optional for version 1):** about 40 reports, the monthly newspaper
   written by Propaganda, absurd decrees, the history book at the end of the game.

## Later

Ministries for 6–10 players (Foreign Affairs, Justice, Communications, Science and
Education, Space Programme), then Joy; national events; cabinet meetings; evidence objects.
