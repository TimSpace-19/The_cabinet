import { createReadStream, existsSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';

/**
 * Sends out the built game page (`pnpm build` writes it to apps/client/dist), so one server
 * runs the whole game online. Only files that exist there are answered; every other request
 * (the rooms' own routes) goes on to Colyseus. In development the page comes from Vite
 * instead and the folder may not exist, which is fine.
 */

const DIST = normalize(join(import.meta.dirname, '../../client/dist'));

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
};

export function servePage(req: IncomingMessage, res: ServerResponse, next: () => void): void {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  let path: string;
  try {
    path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  } catch {
    return next();
  }
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(DIST, path));
  // Never step outside the dist folder (../ tricks).
  if (!file.startsWith(DIST + sep)) return next();
  if (!existsSync(file) || !statSync(file).isFile()) return next();

  res.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
  // Vite gives built files a content hash in their name, so they can be kept a long time;
  // the page itself must always be fresh so a new version reaches everyone.
  res.setHeader(
    'Cache-Control',
    path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
  );
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  createReadStream(file).pipe(res);
}
