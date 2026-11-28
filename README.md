# Cabinet (working title)

An online political satire party game for 3–10 friends. One player is the Great Leader;
everyone else is a minister plotting to overthrow them. Pixel art, paperwork, paranoia.

- Rules and world: [docs/DESIGN.md](docs/DESIGN.md)
- Plan for version 1: [docs/PLAN-V1.md](docs/PLAN-V1.md)
- The first clickable draft (plain HTML): [draft/index.html](draft/index.html)

## Run it

Needs Node 24 and pnpm.

```bash
pnpm install
pnpm dev
```

Then open http://localhost:5173.

## Layout

- `apps/client`: the game in the browser (Phaser 4, TypeScript, Vite)
  - `src/art`: the 16-colour palette, the pixel painter and the sprites
  - `src/scenes`: game screens
  - `src/game`: rules that don't depend on drawing (calendar, later the game state)
- `apps/server`: the multiplayer server (from milestone 4)
