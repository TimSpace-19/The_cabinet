import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from './config';
import { DeskScene } from './scenes/DeskScene';
import { FontTestScene } from './scenes/FontTestScene';
import { loadFonts } from './ui/fonts';
import { game as cabinet } from './game/game';

/**
 * Largest whole-number zoom that fits the window, so every game pixel becomes an equal
 * square of screen pixels. Below 1× (tiny windows) it shrinks smoothly instead.
 */
function fitZoom(): number {
  const z = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  return z >= 1 ? Math.floor(z) : z;
}

async function start(): Promise<void> {
  await loadFonts();
  const params = new URLSearchParams(location.search);
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: VIEW_W,
    height: VIEW_H,
    backgroundColor: '#121110',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.NONE, zoom: fitZoom() },
    // ?fonts opens the font test screen instead of the desk.
    scene: params.has('fonts') ? [FontTestScene] : [DeskScene],
  });
  window.addEventListener('resize', () => game.scale.setZoom(fitZoom()));
  // Development only: the browser console can inspect the engine (game) and the rules (cabinet).
  if (import.meta.env.DEV) Object.assign(window, { game, cabinet });
}

void start();
