/**
 * Writes the game's icon files into apps/client/public from the drawing in src/art/icon.ts.
 * Run it again after changing the icon: `pnpm icons` (from the project folder).
 *
 * Every size is the 32×32 drawing scaled by a whole number, so the pixels stay crisp.
 * Home-screen icons (Apple, Android) sit on the desk colour, since those can't be see-through.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { ICON_SIZE, drawIcon } from '../src/art/icon.ts';
import { PALETTE, type Colour } from '../src/art/palette.ts';

const OUT = join(import.meta.dirname, '../public');

/** The icon as RGBA pixels at 1×. */
function iconPixels(): Uint8Array {
  const px = new Uint8Array(ICON_SIZE * ICON_SIZE * 4);
  drawIcon({
    rect(x: number, y: number, w: number, h: number, c: Colour) {
      const v = parseInt(PALETTE[c].slice(1), 16);
      for (let j = y; j < y + h; j++) {
        for (let i = x; i < x + w; i++) {
          const o = (j * ICON_SIZE + i) * 4;
          px.set([v >> 16, (v >> 8) & 255, v & 255, 255], o);
        }
      }
    },
  });
  return px;
}

/** The icon scaled by `scale`, centred on a `size`×`size` square, optionally on a colour. */
function render(size: number, scale: number, background?: Colour): Uint8Array {
  const src = iconPixels();
  const out = new Uint8Array(size * size * 4);
  if (background) {
    const v = parseInt(PALETTE[background].slice(1), 16);
    for (let o = 0; o < out.length; o += 4) out.set([v >> 16, (v >> 8) & 255, v & 255, 255], o);
  }
  const off = Math.floor((size - ICON_SIZE * scale) / 2);
  for (let y = 0; y < ICON_SIZE * scale; y++) {
    for (let x = 0; x < ICON_SIZE * scale; x++) {
      const s = (Math.floor(y / scale) * ICON_SIZE + Math.floor(x / scale)) * 4;
      if (src[s + 3] === 0) continue;
      out.set(src.subarray(s, s + 4), ((y + off) * size + x + off) * 4);
    }
  }
  return out;
}

function png(size: number, rgba: Uint8Array): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) rows.set(rgba.subarray(y * size * 4, (y + 1) * size * 4), y * (size * 4 + 1) + 1);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** A .ico file holding one PNG (all current browsers read this). */
function ico(size: number, pngData: Buffer): Buffer {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(1, 4);
  head.writeUInt8(size, 6);
  head.writeUInt8(size, 7);
  head.writeUInt16LE(1, 10);
  head.writeUInt16LE(32, 12);
  head.writeUInt32LE(pngData.length, 14);
  head.writeUInt32LE(22, 18);
  return Buffer.concat([head, pngData]);
}

const files: [string, number, number, Colour?][] = [
  ['favicon-32.png', 32, 1],
  ['favicon-96.png', 96, 3],
  ['apple-touch-icon.png', 180, 5, 'desk'],
  ['icon-192.png', 192, 5, 'desk'],
  ['icon-512.png', 512, 14, 'desk'],
];
for (const [name, size, scale, bg] of files) writeFileSync(join(OUT, name), png(size, render(size, scale, bg)));
writeFileSync(join(OUT, 'favicon.ico'), ico(32, png(32, render(32, 1))));
console.log(`Icons written to ${OUT}`);
