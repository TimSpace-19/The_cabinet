import Phaser from 'phaser';
import type { News } from '@cabinet/shared';
import { VIEW_H, VIEW_W } from '../config';
import { label } from '../art/objects';
import { FIGURE_H, FIGURE_W, drawLeader } from '../art/leader';
import { paintTexture } from '../art/painter';
import { hex } from '../art/palette';
import type { Game } from '../game/game';
import { wrap } from './sheet';
import { play } from './sound';

/**
 * The front page after a coup, for every player: it spins onto the desk like in an old
 * film, shows the face of the player the story is about, and goes away with a click (or
 * by itself after a few seconds).
 */

const W = 320, H = 210;
const SEEN_KEY = 'cabinet-news-seen';

/** The last front page this browser tab has shown (kept across reloads). */
export function seenNews(): number {
  return Number(sessionStorage.getItem(SEEN_KEY) ?? 0);
}

export function showNewspaper(scene: Phaser.Scene, g: Game, news: News): Phaser.GameObjects.Container {
  sessionStorage.setItem(SEEN_KEY, String(news.id));
  const v = g.view;
  const about = v.players.find((p) => p.id === news.about);

  if (!scene.textures.exists('newspaper')) {
    paintTexture(scene, 'newspaper', W + 3, H + 3, (p) => {
      p.panel(0, 0, W, H, 'paper').grain(2, 2, W - 4, H - 4, 'paperShade', 0.05, 21);
      p.rect(10, 34, W - 20, 2, 'ink').rect(10, 38, W - 20, 1, 'ink');
      for (let i = 0; i < 7; i++) p.rect(118, 150 + i * 7, i === 6 ? 90 : 190, 2, 'paperShade');
      p.dropShadow(3, 'ink');
    });
  }
  const faceKey = `news-face-${news.id}`;
  if (about && !scene.textures.exists(faceKey)) {
    paintTexture(scene, faceKey, FIGURE_W + 8, FIGURE_H + 8, (p) => {
      p.rect(0, 0, FIGURE_W + 8, FIGURE_H + 8, 'ink').rect(1, 1, FIGURE_W + 6, FIGURE_H + 6, 'paperShade').hatch(1, 1, FIGURE_W + 6, FIGURE_H + 6, 'stone', 3);
      drawLeader(p, 4, 4, about.look);
    });
  }

  const paper = scene.add.container(VIEW_W / 2, VIEW_H / 2 - 6);
  const add = (o: Phaser.GameObjects.GameObject) => paper.add(o);
  add(scene.add.image(-W / 2, -H / 2, 'newspaper').setOrigin(0));
  const x0 = -W / 2, y0 = -H / 2;
  add(label(scene, { x: 0, y: y0 + 8, s: 'THE DAILY TRUTH', size: 40, align: 'center' }));
  add(label(scene, { x: 0, y: y0 + 42, s: v.nation.toUpperCase(), c: 'iron', align: 'center' }));
  add(label(scene, { x: x0 + 118, y: y0 + 62, s: news.kind === 'coup' ? 'COUP!' : 'CRUSHED!', size: 40, c: 'red' }));
  // Headings are wider (3 px between letters), so they wrap at a narrower measure.
  add(label(scene, { x: x0 + 118, y: y0 + 98, s: wrap(news.headline, 150), role: 'heading' }));
  if (about) add(scene.add.image(x0 + 14, y0 + 60, faceKey).setOrigin(0));
  if (about && news.kind === 'failed') {
    // A failed plotter's photo is crossed out in red.
    const g2 = scene.add.graphics().lineStyle(3, hex('red'), 1);
    g2.lineBetween(x0 + 14, y0 + 60, x0 + 14 + FIGURE_W + 8, y0 + 60 + FIGURE_H + 8);
    g2.lineBetween(x0 + 14 + FIGURE_W + 8, y0 + 60, x0 + 14, y0 + 60 + FIGURE_H + 8);
    add(g2);
  }
  add(label(scene, { x: x0 + 14, y: y0 + 148, s: news.kind === 'coup' ? 'THE PEOPLE\nREJOICE' : 'THE PEOPLE\nARE RELIEVED', c: 'iron' }));
  add(label(scene, { x: x0 + 12, y: -y0 - 14, s: `WEEK ${v.week} · 1 COIN`, c: 'iron' }));
  add(label(scene, { x: -x0 - 12, y: -y0 - 14, s: 'CLICK: PUT DOWN', c: 'stone', align: 'right' }));

  // Spin in, the old film way.
  paper.setDepth(97).setScale(0.05).setAngle(-720);
  scene.tweens.add({ targets: paper, scale: 1, angle: -3, duration: 650, ease: 'Cubic.out' });
  scene.cameras.main.shake(200, 0.004);
  // A siren for every coup; the bugle only greets a new Great Leader.
  play('siren');
  if (news.kind === 'coup') play('bugle', 2.4);

  const away = () => {
    if (!paper.active) return;
    scene.tweens.add({ targets: paper, y: VIEW_H + H, angle: 10, duration: 300, ease: 'Quad.in', onComplete: () => paper.destroy() });
  };
  const zone = scene.add.zone(-W / 2, -H / 2, W, H).setOrigin(0).setInteractive({ useHandCursor: true });
  zone.on('pointerdown', away);
  add(zone);
  scene.time.delayedCall(7000, away);
  return paper;
}
