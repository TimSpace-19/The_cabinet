/**
 * Sound effects: recorded CC0 sounds from public/sounds (see SOURCES.md there), played
 * through the browser's audio. Browsers only allow sound after the first click, so the
 * first sound may be silent. One setting for everything: 100%, 50% or off, kept per browser.
 */

export type SoundName = 'stamp' | 'typewriter' | 'phone-ring' | 'line-click' | 'paper' | 'siren' | 'bugle';

/** How much of each sound to play: some recordings are longer than the moment they score. */
const CLIPS: Record<SoundName, { start?: number; duration?: number; gain?: number }> = {
  stamp: { gain: 1 },
  typewriter: { duration: 0.9, gain: 0.7 },
  'phone-ring': { duration: 1.4, gain: 0.6 },
  'line-click': { duration: 0.5, gain: 0.8 },
  paper: { gain: 0.6 },
  siren: { duration: 2.6, gain: 0.45 },
  bugle: { duration: 3.6, gain: 0.6 },
};

const LEVELS = [1, 0.5, 0];
const LEVEL_KEY = 'cabinet-sound';

let ctx: AudioContext | null = null;
const buffers = new Map<SoundName, AudioBuffer | 'loading'>();
let level = Number(localStorage.getItem(LEVEL_KEY) ?? 1);
if (!LEVELS.includes(level)) level = 1;

function audio(): AudioContext | null {
  if (!ctx) {
    try {
      ctx = new AudioContext();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

async function load(name: SoundName): Promise<AudioBuffer | null> {
  const have = buffers.get(name);
  if (have && have !== 'loading') return have;
  if (have === 'loading') return null;
  const a = audio();
  if (!a) return null;
  buffers.set(name, 'loading');
  try {
    const data = await (await fetch(`${import.meta.env.BASE_URL}sounds/${name}.ogg`)).arrayBuffer();
    const buffer = await a.decodeAudioData(data);
    buffers.set(name, buffer);
    return buffer;
  } catch {
    buffers.delete(name);
    return null;
  }
}

/** Plays a sound (fading out at the end of a clip). Silent when the sound is off. */
export function play(name: SoundName, after = 0): void {
  if (level === 0) return;
  void load(name).then((buffer) => {
    const a = audio();
    if (!buffer || !a || level === 0) return;
    const clip = CLIPS[name];
    const src = a.createBufferSource();
    src.buffer = buffer;
    const gain = a.createGain();
    const when = a.currentTime + after;
    const duration = Math.min(clip.duration ?? buffer.duration, buffer.duration - (clip.start ?? 0));
    const volume = (clip.gain ?? 1) * level;
    gain.gain.setValueAtTime(volume, when);
    gain.gain.setValueAtTime(volume, when + Math.max(0, duration - 0.25));
    gain.gain.linearRampToValueAtTime(0.0001, when + duration);
    src.connect(gain).connect(a.destination);
    src.start(when, clip.start ?? 0, duration);
  });
}

/** Loads every sound in the background, so the first stamp is not late. */
export function preload(): void {
  for (const name of Object.keys(CLIPS) as SoundName[]) void load(name);
}

/** The label of the current setting, e.g. "SOUND 100%". */
export function soundLabel(): string {
  return level === 0 ? 'SOUND OFF' : `SOUND ${Math.round(level * 100)}%`;
}

/** Steps through 100% → 50% → off. */
export function nextSoundLevel(): string {
  level = LEVELS[(LEVELS.indexOf(level) + 1) % LEVELS.length];
  localStorage.setItem(LEVEL_KEY, String(level));
  if (level > 0) {
    preload();
    play('stamp');
  }
  return soundLabel();
}
