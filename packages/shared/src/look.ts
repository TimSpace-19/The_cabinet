/** The parts of the Great Leader's portrait that each player chooses in the lobby. */

/** Skin colours; 'shadow' is the dark silhouette of the first portraits. */
export const SKINS = ['light', 'medium', 'brown', 'dark', 'shadow'] as const;
export const CAPS = ['none', 'peaked', 'beret', 'crown', 'plume'] as const;
export const HAIRS = ['bald', 'short', 'slick', 'pompadour'] as const;
export const FACES = ['none', 'thin', 'brush', 'handlebar', 'beard'] as const;
export const GLASSES = ['none', 'aviator', 'round'] as const;
export const UNIFORMS = ['olive', 'steel', 'velvet', 'ink', 'paper'] as const;
export const SASHES = ['none', 'red', 'gold', 'steel'] as const;
export const MEDALS = ['none', 'few', 'many', 'absurd'] as const;

export interface LeaderLook {
  skin: (typeof SKINS)[number];
  cap: (typeof CAPS)[number];
  hair: (typeof HAIRS)[number];
  face: (typeof FACES)[number];
  glasses: (typeof GLASSES)[number];
  uniform: (typeof UNIFORMS)[number];
  sash: (typeof SASHES)[number];
  medals: (typeof MEDALS)[number];
}

/** Every part, its label in the portrait form, and its options in order. */
export const LOOK_PARTS = [
  { key: 'skin', label: 'SKIN', options: SKINS },
  { key: 'cap', label: 'CAP', options: CAPS },
  { key: 'hair', label: 'HAIR', options: HAIRS },
  { key: 'face', label: 'MOUSTACHE', options: FACES },
  { key: 'glasses', label: 'GLASSES', options: GLASSES },
  { key: 'uniform', label: 'UNIFORM', options: UNIFORMS },
  { key: 'sash', label: 'SASH', options: SASHES },
  { key: 'medals', label: 'MEDALS', options: MEDALS },
] as const;

/** The faceless Leader of milestone 2: peaked cap, brush moustache, dark uniform. */
export const DEFAULT_LOOK: LeaderLook = { skin: 'medium', cap: 'peaked', hair: 'short', face: 'brush', glasses: 'none', uniform: 'ink', sash: 'red', medals: 'few' };

export function randomLook(rnd: () => number = Math.random): LeaderLook {
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rnd() * list.length)];
  return { skin: pick(SKINS), cap: pick(CAPS), hair: pick(HAIRS), face: pick(FACES), glasses: pick(GLASSES), uniform: pick(UNIFORMS), sash: pick(SASHES), medals: pick(MEDALS) };
}

/** Accepts only known parts and options, so a client cannot send anything else. */
export function cleanLook(input: unknown): LeaderLook | null {
  if (!input || typeof input !== 'object') return null;
  const out: Record<string, string> = {};
  for (const part of LOOK_PARTS) {
    const v = (input as Record<string, unknown>)[part.key];
    if (typeof v !== 'string' || !(part.options as readonly string[]).includes(v)) return null;
    out[part.key] = v;
  }
  return out as unknown as LeaderLook;
}
