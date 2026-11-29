import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { ROOM_NAME, SERVER_PORT } from '@cabinet/shared';
import { CabinetRoom } from './CabinetRoom.ts';
import { servePage } from './servePage.ts';

/**
 * The Cabinet server. Players' browsers connect over WebSockets; each game is one
 * CabinetRoom, found by its 4-letter code. Online, the same server also sends out the
 * built game page (apps/client/dist), so the whole game lives at one address.
 */
// CABINET_PORT wins; hosting services such as Render give the port in PORT.
const port = Number(process.env.CABINET_PORT ?? process.env.PORT ?? SERVER_PORT);

const server = new Server({
  transport: new WebSocketTransport(),
  greet: false,
  express: (app) => {
    app.use(servePage);
  },
});
server.define(ROOM_NAME, CabinetRoom);

await server.listen(port);
console.log(`Cabinet server listening on port ${port}`);
