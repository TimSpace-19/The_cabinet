import type { LeaderLook } from '@cabinet/shared';
import type { Painter } from './painter';
import { RAMP, type Colour } from './palette';

/**
 * The Great Leader's face, as each player designs it in the lobby. It is drawn wherever the
 * current Leader appears (portraits, mirror, lobby). The look comes from the skin colour, the
 * outline (cap, hair, beard) and the uniform, sash, glasses and medals.
 */

export { SKINS, CAPS, DEFAULT_LOOK, FACES, GLASSES, HAIRS, MEDALS, SASHES, UNIFORMS, type LeaderLook } from '@cabinet/shared';

/** Width and height of the figure in pixels. */
export const FIGURE_W = 56;
export const FIGURE_H = 72;

const HAIR: Colour = 'ink';

/** Skin colour of each choice; 'shadow' is the dark silhouette of the first portraits. */
const SKIN_COLOURS: Record<LeaderLook['skin'], Colour> = {
  light: 'skinLight',
  medium: 'skinMid',
  brown: 'skinBrown',
  dark: 'skinDark',
  shadow: 'charcoal',
};

/** Draws the Leader into the 56 × 72 box at (x, y). */
export function drawLeader(p: Painter, x: number, y: number, look: LeaderLook): void {
  const SKIN = SKIN_COLOURS[look.skin];
  const X = (n: number) => x + n;
  const Y = (n: number) => y + n;
  const uni: Colour = look.uniform;
  const uniDark: Colour = uni === 'paper' ? 'paperShade' : uni === 'ink' ? 'ink' : uni === 'velvet' ? 'ink' : 'charcoal';
  const collar: Colour = uni === 'paper' ? 'gold' : uni === 'ink' ? 'red' : 'goldDark';

  // Body: shoulders and chest in the uniform colour, with a dark outline.
  p.rect(X(6), Y(41), 44, 4, uni).rect(X(2), Y(44), 52, 28, uni);
  p.rect(X(6), Y(40), 44, 1, 'ink').rect(X(2), Y(43), 4, 1, 'ink').rect(X(50), Y(43), 4, 1, 'ink');
  p.rect(X(1), Y(44), 1, 28, 'ink').rect(X(54), Y(44), 1, 28, 'ink');
  p.rect(X(27), Y(46), 2, 26, uniDark);
  p.rect(X(22), Y(40), 12, 4, collar).rect(X(26), Y(41), 4, 3, uniDark);

  // Neck and head.
  p.rect(X(23), Y(35), 10, 7, SKIN);
  p.ellipse(X(28), Y(25), 12, 14, SKIN);
  // Eyes and a nose shadow (glasses, drawn later, cover the eyes).
  p.rect(X(21), Y(23), 3, 2, 'ink').rect(X(32), Y(23), 3, 2, 'ink').rect(X(27), Y(26), 2, 2, RAMP[SKIN].dark);

  // Hair: changes the outline of the head.
  if (look.hair === 'short') p.rect(X(17), Y(12), 22, 5, HAIR).rect(X(15), Y(16), 3, 8, HAIR).rect(X(38), Y(16), 3, 8, HAIR);
  if (look.hair === 'slick') p.ellipse(X(29), Y(14), 14, 5, HAIR).rect(X(15), Y(14), 4, 12, HAIR).rect(X(40), Y(12), 4, 6, HAIR);
  if (look.hair === 'pompadour') p.ellipse(X(27), Y(9), 15, 9, HAIR).rect(X(15), Y(12), 4, 12, HAIR).rect(X(38), Y(12), 4, 12, HAIR);

  // Moustache or beard: shapes that stick out from the face.
  if (look.face === 'thin') p.rect(X(19), Y(30), 18, 1, HAIR);
  if (look.face === 'brush') p.rect(X(22), Y(29), 12, 3, HAIR);
  if (look.face === 'handlebar') p.rect(X(20), Y(29), 16, 2, HAIR).rect(X(15), Y(27), 5, 2, HAIR).rect(X(36), Y(27), 5, 2, HAIR).px(X(14), Y(26), HAIR).px(X(41), Y(26), HAIR);
  if (look.face === 'beard') p.ellipse(X(28), Y(33), 12, 9, HAIR).rect(X(16), Y(24), 3, 9, HAIR).rect(X(37), Y(24), 3, 9, HAIR);

  // Glasses: the only light on the face.
  if (look.glasses === 'aviator') {
    p.rect(X(18), Y(21), 20, 1, 'ink');
    for (const gx of [19, 29]) p.rect(X(gx), Y(22), 8, 4, 'steel').rect(X(gx + 1), Y(26), 6, 1, 'steel').px(X(gx + 1), Y(22), 'paper');
  }
  if (look.glasses === 'round') {
    p.rect(X(26), Y(23), 4, 1, 'goldDark');
    for (const gx of [22, 34]) p.disc(X(gx), Y(24), 4, 'goldDark').disc(X(gx), Y(24), 3, 'iron').px(X(gx - 1), Y(22), 'paperShade');
  }

  // Headwear.
  if (look.cap === 'peaked') {
    const capC: Colour = uni === 'paper' ? 'paper' : uni;
    p.rect(X(15), Y(1), 26, 10, capC).frame(X(15), Y(1), 26, 10, 'ink').rect(X(16), Y(8), 24, 2, 'red');
    p.rect(X(11), Y(10), 34, 4, 'ink').rect(X(25), Y(3), 6, 5, 'gold').px(X(27), Y(4), 'paper');
  }
  if (look.cap === 'beret') {
    p.ellipse(X(26), Y(10), 15, 6, 'velvet').ring(X(26), Y(10), 15, 6, 'ink').rect(X(16), Y(13), 24, 2, 'ink').disc(X(35), Y(9), 2, 'gold');
  }
  if (look.cap === 'crown') {
    p.rect(X(16), Y(6), 24, 8, 'gold').frame(X(16), Y(6), 24, 8, 'goldDark');
    for (const cx of [16, 23, 30, 37]) p.rect(X(cx), Y(1), 3, 5, 'gold').px(X(cx + 1), Y(0), 'goldDark');
    p.px(X(22), Y(9), 'red').px(X(28), Y(9), 'steel').px(X(34), Y(9), 'red');
  }
  if (look.cap === 'plume') {
    p.ellipse(X(28), Y(9), 20, 6, 'ink').rect(X(9), Y(9), 38, 4, 'ink').rect(X(12), Y(9), 32, 1, 'gold');
    p.ellipse(X(36), Y(2), 5, 4, 'red').ellipse(X(40), Y(0), 4, 3, 'paper').disc(X(28), Y(6), 2, 'gold');
  }

  // Sash from the left shoulder to the right hip.
  if (look.sash !== 'none') {
    const sashC: Colour = look.sash;
    for (let i = 0; i < 28; i++) p.rect(X(10 + Math.round(i * 1.25)), Y(44 + i), 5, 1, sashC);
  }

  // Epaulettes and medals.
  const medal = (mx: number, my: number) => p.rect(X(mx), Y(my), 3, 3, 'red').disc(X(mx + 1), Y(my + 5), 2, 'gold').px(X(mx), Y(my + 4), 'paper');
  if (look.medals === 'many' || look.medals === 'absurd') {
    p.rect(X(3), Y(41), 10, 4, 'gold').rect(X(43), Y(41), 10, 4, 'gold');
    for (let i = 0; i < 4; i++) p.px(X(4 + i * 2), Y(45), 'gold').px(X(44 + i * 2), Y(45), 'gold');
  }
  const spots: [number, number][] = {
    none: [],
    few: [[33, 49], [38, 49], [43, 49]],
    many: [[33, 49], [38, 49], [43, 49], [33, 58], [38, 58], [43, 58], [6, 49], [11, 49]],
    absurd: [[33, 48], [38, 48], [43, 48], [48, 48], [33, 56], [38, 56], [43, 56], [48, 56], [33, 64], [38, 64], [43, 64], [6, 48], [11, 48], [16, 48], [6, 56], [11, 56], [16, 56], [6, 64], [11, 64]],
  }[look.medals] as [number, number][];
  for (const [mx, my] of spots) medal(mx, my);
}
