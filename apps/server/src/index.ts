import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { ROOM_NAME, SERVER_PORT } from '@cabinet/shared';
import { CabinetRoom } from './CabinetRoom.ts';

/**
 * The Cabinet server. Players' browsers connect over WebSockets on SERVER_PORT; each game
 * is one CabinetRoom, found by its 4-letter code.
 */
// Its own variable: hosting tools often set PORT for the web page, which runs elsewhere.
const port = Number(process.env.CABINET_PORT ?? SERVER_PORT);

const server = new Server({
  transport: new WebSocketTransport(),
  greet: false,
});
server.define(ROOM_NAME, CabinetRoom);

await server.listen(port);
console.log(`Cabinet server listening on ws://localhost:${port}`);
