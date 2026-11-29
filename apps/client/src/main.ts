import Phaser from 'phaser';
import { VIEW_H, VIEW_W } from './config';
import { DeskScene } from './scenes/DeskScene';
import { LobbyScene } from './scenes/LobbyScene';
import { FontTestScene } from './scenes/FontTestScene';
import { PortraitTestScene } from './scenes/PortraitTestScene';
import { LivingTestScene } from './scenes/LivingTestScene';
import { ReportsTestScene } from './scenes/ReportsTestScene';
import { DecreesTestScene } from './scenes/DecreesTestScene';
import { MineTestScene } from './scenes/MineTestScene';
import { loadFonts } from './ui/fonts';
import { game as cabinet } from './game/game';

/**
 * The zoom that fills the window (keeping the 16:9 shape), so there is no black border.
 * It is not a whole number, so some game pixels are one screen pixel wider than others;
 * on high-resolution screens that can't be seen. Chosen by the user on 29 Nov.
 */
function fitZoom(): number {
  return Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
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
    // The lobby comes first. ?desk opens the single-player desk; ?fonts, ?portraits
    // ?living, ?reports and ?decrees open test screens.
    scene: params.has('fonts') ? [FontTestScene] : params.has('portraits') ? [PortraitTestScene] : params.has('living') ? [LivingTestScene, DeskScene] : params.has('reports') ? [ReportsTestScene, DeskScene] : params.has('decrees') ? [DecreesTestScene, DeskScene] : params.has('mine') ? [MineTestScene] : params.has('desk') ? [DeskScene] : [LobbyScene, DeskScene],
  });
  window.addEventListener('resize', () => game.scale.setZoom(fitZoom()));
  // Development only: the browser console can inspect the engine (game) and the rules (cabinet).
  if (import.meta.env.DEV) Object.assign(window, { game, cabinet });
}

void start();
