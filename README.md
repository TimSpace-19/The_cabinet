# Cabinet (working title)

An online political satire party game for 3–10 friends. One player is the Great Leader;
everyone else is a minister plotting to overthrow them. Pixel art, paperwork, paranoia.

- Rules and world: [docs/DESIGN.md](docs/DESIGN.md)
- Plan for version 1: [docs/PLAN-V1.md](docs/PLAN-V1.md)
- The first clickable draft (plain HTML): [draft/index.html](draft/index.html)

## Run it

Needs Node 24 or newer and pnpm.

```bash
pnpm install
pnpm dev
```

`pnpm dev` starts the game (http://localhost:5173) and the server (ws://localhost:2567).
Open the game, write your name and found a cabinet; friends join with its code or the invite
link. On Windows PowerShell type `pnpm.cmd` instead of `pnpm` (the script version is blocked).

Test pages: `?desk` (single-player desk without a server), `?portraits` (Leader faces),
`?fonts` (font choices).

## Put it online (Render)

One Node server runs the rooms and also sends out the built page, so the whole game lives
at one address. `render.yaml` describes it for [Render](https://render.com):

1. Push the repository to GitHub.
2. On render.com, sign up (with GitHub is easiest), then **New > Blueprint**, pick this
   repository and confirm. Render builds it (`pnpm install`, `pnpm build`) and starts it
   (`npm start`). The first build takes a few minutes.
3. The game is at the address Render shows, e.g. `https://cabinet-xyz.onrender.com`.
   Every push to `main` deploys again by itself.

On the free plan the server sleeps after about 15 minutes without players; the next visitor
waits about a minute while it wakes. Rooms live in memory, so a deploy or a restart ends
every running game.

To be found on Google: in Google Search Console add the address, verify it (the HTML-tag
method: put the tag Google gives you in `apps/client/index.html`), then send
`sitemap.xml`. The icon is drawn in `apps/client/src/art/icon.ts`; `pnpm icons` writes
the icon files again after a change.

To try the online version on your own computer: `pnpm build`, then `PORT=3000 npm start`
and open http://localhost:3000.

## Layout

- `apps/client`: the game in the browser (Phaser 4, TypeScript, Vite)
  - `src/art`: the 16-colour palette, the pixel painter and the sprites
  - `src/scenes`: game screens
  - `src/game`: rules that don't depend on drawing (calendar, later the game state)
- `apps/server`: the multiplayer server (Node + Colyseus): rooms, lobby, the draw
- `packages/shared`: what both sides must agree on (posts, portrait parts, room messages)
