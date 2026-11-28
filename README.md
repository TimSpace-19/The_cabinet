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

## Layout

- `apps/client`: the game in the browser (Phaser 4, TypeScript, Vite)
  - `src/art`: the 16-colour palette, the pixel painter and the sprites
  - `src/scenes`: game screens
  - `src/game`: rules that don't depend on drawing (calendar, later the game state)
- `apps/server`: the multiplayer server (Node + Colyseus): rooms, lobby, the draw
- `packages/shared`: what both sides must agree on (posts, portrait parts, room messages)
