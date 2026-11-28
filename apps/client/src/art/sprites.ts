import Phaser from 'phaser';
import { spriteFromRows } from './painter';

/**
 * Small sprites drawn pixel by pixel. Milestone 1 has only the telephone, to prove the
 * pipeline; milestone 2 draws the full desk.
 */
export function makeSprites(scene: Phaser.Scene): void {
  spriteFromRows(
    scene,
    'telephone',
    [
      '..KKKKK..............KKKKK..',
      '.KCCCCCK............KCCCCCK.',
      '.KCCCCCKKKKKKKKKKKKKKCCCCCK.',
      '.KCCCCCCCCCCCCCCCCCCCCCCCCK.',
      '..KKKKKKKKKKKKKKKKKKKKKKKK..',
      '....KK..............KK......',
      '...KKKKKKKKKKKKKKKKKKKKKK...',
      '..KCCCCCCCCCCCCCCCCCCCCCCK..',
      '.KCCCCCCCKKKKKKKKKCCCCCCCCK.',
      '.KCCCCCCKIPIIPIIPIKCCCCCCCK.',
      '.KCCCCCKIIIIIIIIIIIKCCCCCCK.',
      '.KCCCCCKPIIIKKKIIIPKCCRRCCK.',
      '.KCCCCCKIIIKRRRKIIIKCCRRCCK.',
      '.KCCCCCKPIIIKKKIIIPKCCCCCCK.',
      '.KCCCCCKIIIIIIIIIIIKCCCCCCK.',
      '.KCCCCCCKIPIIPIIPIKCCCCCCCK.',
      '.KCCCCCCCKKKKKKKKKCCCCCCCCK.',
      'KCCCCCCCCCCCCCCCCCCCCCCCCCCK',
      'KKKKKKKKKKKKKKKKKKKKKKKKKKKK',
    ],
    { K: 'ink', C: 'charcoal', I: 'iron', P: 'paperShade', R: 'red' },
  );
}
