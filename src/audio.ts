// 8-bit audio, fully synthesized with the Web Audio API (no audio files).
import { save } from './save';

export type Song = 'off' | 'lobby' | 'game' | 'zen';
export type Sfx = 'click' | 'tap' | 'plop' | 'serve' | 'gold' | 'done' | 'miss' | 'rainbow' | 'freeze' | 'swap' | 'clean' | 'level' | 'over' | 'buy' | 'meow' | 'spill' | 'tip' | 'critic' | 'lucky';
type Wave = OscillatorType;

let ctx: AudioContext | null = null;
let master: GainNode, sfxBus: GainNode, musicBus: GainNode, noiseBuf: AudioBuffer;
let unlocked = false, want: Song = 'off', playing: Song = 'off';
let bpm = 120, timer = 0, nextT = 0, stepN = 0, bus: GainNode | null = null;
const last: Record<string, number> = {};

/** Browsers only allow audio after a user gesture, so the context is created on the first tap. */
function ensure(): AudioContext | null {
  if (!unlocked) return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    master = ctx.createGain(); master.gain.value = 0.7;
    sfxBus = ctx.createGain(); musicBus = ctx.createGain(); musicBus.gain.value = 0.5;
    sfxBus.connect(master); musicBus.connect(master); master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.4), ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(c: AudioContext, dest: AudioNode, f: number, t: number, d: number, type: Wave, vol: number, slideTo = 0): void {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + d * 0.9);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + d + 0.02);
}
function noise(c: AudioContext, dest: AudioNode, t: number, d: number, vol: number, highpass: number): void {
  const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
  s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = highpass;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + d + 0.02);
}
function kick(c: AudioContext, dest: AudioNode, t: number): void {
  const o = c.createOscillator(), g = c.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.1);
  g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.16);
}

// ---------- sound effects ----------
export function sfx(name: Sfx): void {
  if (!save.settings.sound) return;
  const c = ensure(); if (!c) return;
  const now = c.currentTime;
  if (now - (last[name] ?? -1) < 0.04) return;
  last[name] = now;
  const d = sfxBus, t = now + 0.005;
  const run = (fs: number[], gap: number, len: number, type: Wave, vol: number): void => fs.forEach((f, i) => tone(c, d, f, t + i * gap, len, type, vol));
  switch (name) {
    case 'click': tone(c, d, 660, t, 0.05, 'square', 0.07); break;
    case 'tap': tone(c, d, 330, t, 0.07, 'square', 0.09, 520); break;
    case 'plop': tone(c, d, 420, t, 0.12, 'triangle', 0.25, 140); break;
    case 'serve': run([988, 1319], 0.07, 0.1, 'square', 0.07); break;
    case 'gold': run([1319, 1568, 2093], 0.06, 0.1, 'square', 0.07); break;
    case 'done': run([523, 659, 784, 1047], 0.06, 0.12, 'square', 0.08); break;
    case 'buy': run([988, 1319], 0.08, 0.14, 'square', 0.08); break;
    case 'miss': tone(c, d, 300, t, 0.18, 'sawtooth', 0.09, 150); tone(c, d, 220, t + 0.15, 0.25, 'sawtooth', 0.09, 90); break;
    case 'rainbow': tone(c, d, 300, t, 0.45, 'square', 0.08, 1500); run([1047, 1319, 1568, 2093], 0.07, 0.12, 'triangle', 0.12); break;
    case 'freeze': tone(c, d, 1600, t, 0.35, 'triangle', 0.1, 300); noise(c, d, t, 0.2, 0.05, 6000); break;
    case 'swap': run([500, 750], 0.08, 0.09, 'square', 0.07); break;
    case 'clean': noise(c, d, t, 0.35, 0.12, 1200); tone(c, d, 200, t, 0.3, 'sawtooth', 0.04, 700); break;
    case 'level': run([392, 523, 659, 784, 1047], 0.09, 0.15, 'square', 0.08); break;
    case 'meow': tone(c, d, 500, t, 0.2, 'triangle', 0.14, 950); tone(c, d, 900, t + 0.18, 0.2, 'triangle', 0.12, 420); break;
    case 'spill': noise(c, d, t, 0.3, 0.1, 500); break;
    case 'tip': run([1568, 2093], 0.05, 0.08, 'square', 0.06); break;
    case 'critic': run([196, 196, 262, 330], 0.16, 0.22, 'sawtooth', 0.08); break;
    case 'lucky': run([784, 988, 1175, 1568, 1976], 0.06, 0.1, 'triangle', 0.12); break;
    case 'over': run([392, 330, 262, 196], 0.22, 0.3, 'triangle', 0.2); break;
  }
}

// ---------- music ----------
// Notes are scale degrees of the D "yo" pentatonic scale (D E G A B); '.' is a rest, '-' holds the previous note.
const SCALE = [0, 2, 5, 7, 9];
const midi = (base: number, d: number): number => base + SCALE[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5);
const hz = (m: number): number => 440 * 2 ** ((m - 69) / 12);
interface Tune { bpm: number; lead: string[]; bass: string[]; arp: number[][]; arpEvery: number; wave: Wave; leadVol: number; drums: boolean }
type Notes = ({ d: number; len: number } | undefined)[];
const compile = (bars: string[]): Notes => {
  const out: Notes = Array(64).fill(undefined);
  bars.forEach((bar, b) => {
    let cur = -1;
    bar.split(' ').forEach((tok, k) => {
      const s = b * 16 + k;
      if (/^\d$/.test(tok)) { out[s] = { d: Number(tok), len: 1 }; cur = s; }
      else if (tok === '-' && cur >= 0) out[cur]!.len++;
    });
  });
  return out;
};
const GAME: Tune = {
  bpm: 120, wave: 'square', leadVol: 0.07, drums: true, arpEvery: 1,
  lead: ['5 . 7 . 8 . 7 . 5 . 4 . 3 . . .', '4 . 5 . 7 . 5 . 4 . 3 . 2 . . .', '5 . 7 . 8 . 9 . 8 . 7 . 5 . . .', '7 . 5 . 4 . 3 . 4 . 5 - - - . .'],
  bass: ['0 . . 0 . . 0 . 2 . . 2 . . 3 .', '3 . . 3 . . 3 . 1 . . 1 . . 2 .', '0 . . 0 . . 0 . 2 . . 2 . . 3 .', '3 . . 3 . . 1 . 1 . . 2 . . 3 .'],
  arp: [[0, 2, 3, 5], [1, 3, 4, 6], [0, 2, 3, 5], [3, 5, 6, 8]],
};
const LOBBY: Tune = {
  bpm: 92, wave: 'triangle', leadVol: 0.14, drums: false, arpEvery: 2,
  lead: ['5 . . . 7 . . . 8 . . . 7 . . .', '5 . . . 4 . . . 3 - - - . . . .', '4 . . . 5 . . . 7 . . . 5 . . .', '4 . . . 3 . . . 2 - - - . . . .'],
  bass: ['0 . . . . . . . 0 . . . . . . .', '3 . . . . . . . 3 . . . . . . .', '0 . . . . . . . 2 . . . . . . .', '3 . . . . . . . 1 . . . . . . .'],
  arp: [[0, 2, 3, 5], [1, 3, 4, 6], [0, 2, 3, 5], [3, 5, 6, 8]],
};
const TUNES: Record<Exclude<Song, 'off'>, Tune & { leadN: Notes; bassN: Notes }> = {
  game: { ...GAME, leadN: compile(GAME.lead), bassN: compile(GAME.bass) },
  lobby: { ...LOBBY, leadN: compile(LOBBY.lead), bassN: compile(LOBBY.bass) },
  zen: { ...LOBBY, bpm: 76, wave: 'sine', leadN: compile(LOBBY.lead), bassN: compile(LOBBY.bass) },
};

function schedule(c: AudioContext, tune: (typeof TUNES)['game'], s: number, t: number, spb: number): void {
  const dest = bus!, bar = Math.floor(s / 16), k = s % 16;
  const lead = tune.leadN[s], bass = tune.bassN[s];
  if (lead) tone(c, dest, hz(midi(62, lead.d)), t, lead.len * spb * 0.92, tune.wave, tune.leadVol);
  if (bass) tone(c, dest, hz(midi(38, bass.d)), t, bass.len * spb * 0.95, 'triangle', 0.18);
  if (k % tune.arpEvery === 0) {
    const set = tune.arp[bar];
    tone(c, dest, hz(midi(62, set[(k / tune.arpEvery) % set.length])), t, spb * tune.arpEvery * 0.8, 'triangle', 0.035);
  }
  if (tune.drums) {
    if (k === 0 || k === 8 || (k === 10 && bar % 2)) kick(c, dest, t);
    if (k === 4 || k === 12) noise(c, dest, t, 0.09, 0.1, 1500);
    if (k % 2 === 0) noise(c, dest, t, 0.03, 0.03, 7000);
  }
}
function pump(): void {
  if (!ctx || !bus || playing === 'off') return;
  const tune = TUNES[playing];
  while (nextT < ctx.currentTime + 0.3) {
    const spb = 60 / bpm / 4;
    schedule(ctx, tune, stepN, nextT, spb);
    nextT += spb; stepN = (stepN + 1) % 64;
  }
}
function applyMusic(): void {
  const c = ensure();
  const target: Song = save.settings.music ? want : 'off';
  if (!c || target === playing) return;
  if (bus) { const old = bus; old.gain.setTargetAtTime(0, c.currentTime, 0.05); window.setTimeout(() => old.disconnect(), 400); bus = null; }
  window.clearInterval(timer); playing = target;
  if (target === 'off') return;
  bus = c.createGain(); bus.connect(musicBus);
  bpm = TUNES[target].bpm; nextT = c.currentTime + 0.08; stepN = 0;
  timer = window.setInterval(pump, 90); pump();
}

export function setMusic(song: Song): void { if (song !== want) { want = song; applyMusic(); } }
export function setBpm(v: number): void { bpm = v; }
export function duckMusic(on: boolean): void { if (ctx) musicBus.gain.setTargetAtTime(on ? 0.12 : 0.5, ctx.currentTime, 0.05); }
/** Re-reads the sound and music settings. */
export function syncAudio(): void { applyMusic(); }

const unlock = (): void => { unlocked = true; syncAudio(); };
['pointerdown', 'touchend', 'keydown'].forEach((e) => addEventListener(e, unlock, { passive: true }));
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  if (document.hidden) void ctx.suspend(); else void ctx.resume();
});