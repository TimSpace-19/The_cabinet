import Phaser from 'phaser';
import { DECREE_WEEKS, type News } from '@cabinet/shared';
import { VIEW_H, VIEW_W } from '../config';
import { label } from '../art/objects';
import { FIGURE_H, FIGURE_W, drawLeader } from '../art/leader';
import { paintTexture } from '../art/painter';
import { hex } from '../art/palette';
import type { Game } from '../game/game';
import { wrap } from './sheet';
import { play } from './sound';

/**
 * THE DAILY TRUTH, for every player. After a coup or a failed plot it spins onto the desk
 * at once with the face of the player the story is about; every half year it prints the
 * Great Leader's decrees. It goes away with a click (or by itself after a few seconds).
 */

const W = 320, H = 210;
const SEEN_KEY = 'cabinet-news-seen';
const x0 = -W / 2, y0 = -H / 2;

/** The last front page this browser tab has shown (kept across reloads). */
export function seenNews(): number {
  return Number(sessionStorage.getItem(SEEN_KEY) ?? 0);
}

type Add = (o: Phaser.GameObjects.GameObject) => void;

/** The face of a player in a photo frame (cached per paper). */
function face(scene: Phaser.Scene, g: Game, news: News): string | null {
  const about = g.view.players.find((p) => p.id === news.about);
  if (!about) return null;
  const key = `news-face-${news.id}`;
  if (!scene.textures.exists(key)) {
    paintTexture(scene, key, FIGURE_W + 8, FIGURE_H + 8, (p) => {
      p.rect(0, 0, FIGURE_W + 8, FIGURE_H + 8, 'ink').rect(1, 1, FIGURE_W + 6, FIGURE_H + 6, 'paperShade').hatch(1, 1, FIGURE_W + 6, FIGURE_H + 6, 'stone', 3);
      drawLeader(p, 4, 4, about.look);
    });
  }
  return key;
}

/** Grey lines standing in for the article nobody reads; returns the y below them. */
function fakeText(scene: Phaser.Scene, add: Add, x: number, y: number, w: number, n: number): number {
  const g = scene.add.graphics().fillStyle(hex('paperShade'), 1);
  for (let i = 0; i < n; i++) g.fillRect(x, y + i * 6, i === n - 1 ? Math.round(w * 0.6) : w, 2);
  add(g);
  return y + n * 6;
}

function coupPage(scene: Phaser.Scene, g: Game, news: News, add: Add): void {
  fakeText(scene, add, x0 + 118, y0 + 150, 190, 7);
  add(label(scene, { x: x0 + 118, y: y0 + 62, s: news.kind === 'coup' ? 'COUP!' : 'CRUSHED!', size: 40, c: 'red' }));
  // Headings are wider (3 px between letters), so they wrap at a narrower measure.
  add(label(scene, { x: x0 + 118, y: y0 + 98, s: wrap(news.headline, 150), role: 'heading' }));
  const key = face(scene, g, news);
  if (key) add(scene.add.image(x0 + 14, y0 + 60, key).setOrigin(0));
  if (key && news.kind === 'failed') {
    // A failed plotter's photo is crossed out in red.
    const g2 = scene.add.graphics().lineStyle(3, hex('red'), 1);
    g2.lineBetween(x0 + 14, y0 + 60, x0 + 14 + FIGURE_W + 8, y0 + 60 + FIGURE_H + 8);
    g2.lineBetween(x0 + 14 + FIGURE_W + 8, y0 + 60, x0 + 14, y0 + 60 + FIGURE_H + 8);
    add(g2);
  }
  add(label(scene, { x: x0 + 14, y: y0 + 148, s: news.kind === 'coup' ? 'THE PEOPLE\nREJOICE' : 'THE PEOPLE\nARE RELIEVED', c: 'iron' }));
}

/** The decrees paper: a red band "by order of", then one column per decree (look B, picked 29 Nov). */
function decreesPage(scene: Phaser.Scene, g: Game, news: News, add: Add): void {
  const band = scene.add.graphics().fillStyle(hex('red'), 1).fillRect(x0 + 10, y0 + 58, W - 20, 16);
  add(band);
  add(label(scene, { x: 0, y: y0 + 61, s: `BY ORDER OF THE GREAT LEADER ${(g.view.players.find((p) => p.id === news.about)?.name ?? '').toUpperCase()}`, c: 'paper', align: 'center' }));
  const list = news.decrees ?? [];
  const top = y0 + 82, bottom = y0 + H - 22;
  if (!list.length) {
    add(label(scene, { x: 0, y: top + 4, s: wrap(news.headline, W - 60), role: 'heading', align: 'center' }));
    fakeText(scene, add, x0 + 20, top + 50, W - 40, 9);
    return;
  }
  const cols = list.length;
  const cw = Math.floor((W - 16 - (cols - 1) * 8) / cols);
  const rules = scene.add.graphics().fillStyle(hex('ink'), 1);
  list.forEach((d, i) => {
    const x = x0 + 8 + i * (cw + 8);
    if (i > 0) rules.fillRect(x - 5, top, 1, bottom - top);
    add(label(scene, { x, y: top, s: `DECREE ${i + 1}`, c: 'red' }));
    const t = label(scene, { x, y: top + 16, s: wrap(d, cols === 1 ? Math.round(cw * 0.7) : cw), role: cols === 1 ? 'heading' : 'body' });
    add(t);
    const y = top + 16 + Math.round(t.height);
    fakeText(scene, add, x, y, cw, Math.max(1, Math.floor((bottom - y) / 6)));
  });
  add(rules);
}

export function showNewspaper(scene: Phaser.Scene, g: Game, news: News, stay = false): Phaser.GameObjects.Container {
  // A test print (`stay`) is not a real front page: it must not count as seen.
  if (!stay) sessionStorage.setItem(SEEN_KEY, String(news.id));
  const v = g.view;
  if (!scene.textures.exists('newspaper')) {
    paintTexture(scene, 'newspaper', W + 3, H + 3, (p) => {
      p.panel(0, 0, W, H, 'paper').grain(2, 2, W - 4, H - 4, 'paperShade', 0.05, 21);
      p.rect(10, 34, W - 20, 2, 'ink').rect(10, 38, W - 20, 1, 'ink');
      p.dropShadow(3, 'ink');
    });
  }

  const paper = scene.add.container(VIEW_W / 2, VIEW_H / 2 - 6);
  const add: Add = (o) => paper.add(o);
  add(scene.add.image(x0, y0, 'newspaper').setOrigin(0));
  add(label(scene, { x: 0, y: y0 + 8, s: 'THE DAILY TRUTH', size: 40, align: 'center' }));
  add(label(scene, { x: 0, y: y0 + 42, s: v.nation.toUpperCase(), c: 'iron', align: 'center' }));
  if (news.kind === 'decrees') decreesPage(scene, g, news, add);
  else coupPage(scene, g, news, add);
  const issue = news.kind === 'decrees' ? `HALF YEAR ${Math.max(1, Math.round(v.week / DECREE_WEEKS))}` : `WEEK ${v.week}`;
  // How the ministers took the last decrees, where the price would be.
  const tally = news.applause ? `APPLAUSE ${news.applause.applaud} · GRUMBLES ${news.applause.grumble}` : null;
  add(label(scene, { x: x0 + 12, y: -y0 - 14, s: tally ? issue : `${issue} · 1 COIN`, c: 'iron' }));
  add(label(scene, { x: -x0 - 12, y: -y0 - 14, s: tally ?? 'CLICK: PUT DOWN', c: tally ? 'red' : 'stone', align: 'right' }));

  // Spin in, the old film way.
  paper.setDepth(97).setScale(0.05).setAngle(-720);
  scene.tweens.add({ targets: paper, scale: 1, angle: -3, duration: 650, ease: 'Cubic.out' });
  scene.cameras.main.shake(200, 0.004);
  // A siren for every coup; the bugle only greets a new Great Leader. Decrees just rustle.
  if (news.kind === 'decrees') play('paper');
  else play('siren');
  if (news.kind === 'coup') play('bugle', 2.4);

  const away = () => {
    if (!paper.active) return;
    scene.tweens.add({ targets: paper, y: VIEW_H + H, angle: 10, duration: 300, ease: 'Quad.in', onComplete: () => paper.destroy() });
  };
  const zone = scene.add.zone(x0, y0, W, H).setOrigin(0).setInteractive({ useHandCursor: true });
  zone.on('pointerdown', away);
  add(zone);

  // Ministers may applaud or grumble at the newest decrees (the Leader hears who grumbled).
  const newest = v.papers.filter((p) => p.kind === 'decrees').at(-1)?.id === news.id;
  const react = news.kind === 'decrees' && !!news.decrees?.length && !!v.canReact && newest;
  if (react) {
    ([['APPLAUD', true, 'ink'], ['GRUMBLE', false, 'red']] as const).forEach(([word, applaud, c], i) => {
      const bx = i === 0 ? -94 : 6, by = -y0 + 8, bw = 88, bh = 22;
      const box = scene.add.graphics().fillStyle(hex('paper'), 1).fillRect(bx, by, bw, bh).lineStyle(2, hex(c), 1).strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
      add(box);
      add(label(scene, { x: bx + bw / 2, y: by + 6, s: word, role: 'heading', c, align: 'center' }));
      const hit = scene.add.zone(bx, by, bw, bh).setOrigin(0).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => {
        g.act({ t: 'react', applaud });
        play('stamp');
        away();
      });
      add(hit);
    });
  }
  if (!stay) scene.time.delayedCall(react ? 20000 : news.kind === 'decrees' ? 12000 : 7000, away);
  return paper;
}
