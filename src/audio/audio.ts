import { clamp } from '../core/math';
import { Music } from './music';

type Voice = (a: AudioEngine, t: number, out: AudioNode, p: number) => void;

/** Synthesised sound effects. Nothing is loaded; every sound is built from oscillators and noise. */
export class AudioEngine {
  ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private musicBus!: GainNode;
  private noiseBuf!: AudioBuffer;
  music: Music | null = null;
  volumes = { master: 0.8, sfx: 0.9, music: 0.6 };
  private readonly last = new Map<string, number>();
  /** Listener position; sounds pan and fade around it. */
  ear = { x: 0, z: 0 };
  private wanted: { track: string; intensity: number } = { track: '', intensity: 0 };

  /** Browsers only allow audio after a click or key press. */
  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext;
    if (!Ctx) return;
    const c = new Ctx({ latencyHint: 'interactive' });
    this.ctx = c;
    this.master = c.createGain();
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 5;
    comp.attack.value = 0.003;
    comp.release.value = 0.16;
    this.master.connect(comp).connect(c.destination);
    this.sfx = c.createGain();
    this.sfx.connect(this.master);
    this.musicBus = c.createGain();
    this.musicBus.connect(this.master);
    const n = c.sampleRate * 2;
    this.noiseBuf = c.createBuffer(1, n, c.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.applyVolumes();
    this.music = new Music(c, this.musicBus, this.noiseBuf);
    this.music.play(this.wanted.track);
    this.music.intensity = this.wanted.intensity;
  }

  applyVolumes(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.volumes.master, t, 0.03);
    this.sfx.gain.setTargetAtTime(this.volumes.sfx, t, 0.03);
    this.musicBus.gain.setTargetAtTime(this.volumes.music * 0.8, t, 0.03);
  }

  track(name: string): void {
    this.wanted.track = name;
    this.music?.play(name);
  }

  intensity(v: number): void {
    this.wanted.intensity = v;
    if (this.music) this.music.intensity = v;
  }

  update(): void {
    this.music?.update();
  }

  /** Plays an effect. Position is optional; menus and the player are centred. */
  play(name: string, at?: { x: number; z: number }, volume = 1, pitch = 1): void {
    const c = this.ctx;
    const v = VOICES[name];
    if (!c || !v || c.state !== 'running') return;
    const t = c.currentTime;
    // The same sound twice within a few milliseconds only adds loudness.
    if (t - (this.last.get(name) ?? -1) < 0.035) return;
    this.last.set(name, t);
    let gain = volume;
    let pan = 0;
    if (at) {
      const dx = at.x - this.ear.x;
      const dz = at.z - this.ear.z;
      const d = Math.hypot(dx, dz);
      gain *= clamp(1 - (d - 5) / 24, 0, 1);
      if (gain < 0.03) return;
      pan = clamp(((dx - dz) * 0.7071) / 13, -0.75, 0.75);
    }
    const g = c.createGain();
    g.gain.value = gain;
    const p = c.createStereoPanner();
    p.pan.value = pan;
    g.connect(p).connect(this.sfx);
    v(this, t, g, pitch * (0.96 + Math.random() * 0.08));
    setTimeout(() => p.disconnect(), 4000);
  }

  // ---------------------------------------------------------------- building blocks

  /** Filtered noise burst. */
  noise(t: number, out: AudioNode, o: { type?: BiquadFilterType; f: number; f2?: number; q?: number; a?: number; d: number; v: number }): void {
    const c = this.ctx!;
    const s = c.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = o.type ?? 'bandpass';
    f.frequency.setValueAtTime(o.f, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.a ?? 0.002) + o.d);
    f.Q.value = o.q ?? 1;
    const g = c.createGain();
    env(g.gain, t, o.a ?? 0.002, o.d, o.v);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random() * 1.5);
    s.stop(t + (o.a ?? 0.002) + o.d + 0.05);
  }

  tone(t: number, out: AudioNode, o: { type?: OscillatorType; f: number; f2?: number; a?: number; d: number; v: number; detune?: number }): void {
    const c = this.ctx!;
    const s = c.createOscillator();
    s.type = o.type ?? 'sine';
    s.frequency.setValueAtTime(o.f, t);
    if (o.f2) s.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + (o.a ?? 0.002) + o.d);
    if (o.detune) s.detune.value = o.detune;
    const g = c.createGain();
    env(g.gain, t, o.a ?? 0.002, o.d, o.v);
    s.connect(g).connect(out);
    s.start(t);
    s.stop(t + (o.a ?? 0.002) + o.d + 0.05);
  }

  /** Inharmonic partials: bells and struck metal. */
  metal(t: number, out: AudioNode, base: number, d: number, v: number, ratios = [1, 2.32, 3.86, 5.41, 7.13]): void {
    ratios.forEach((r, i) => this.tone(t, out, { type: i % 2 ? 'triangle' : 'sine', f: base * r, d: d / (1 + i * 0.55), v: v / (1 + i * 0.8) }));
  }
}

function env(p: AudioParam, t: number, a: number, d: number, v: number): void {
  p.setValueAtTime(0.0001, t);
  p.linearRampToValueAtTime(v, t + a);
  p.exponentialRampToValueAtTime(0.0001, t + a + d);
}

export const VOICES: Record<string, Voice> = {
  // swings
  swing: (a, t, o, p) => a.noise(t, o, { f: 900 * p, f2: 2600 * p, q: 1.3, a: 0.03, d: 0.11, v: 0.42 }),
  swingFast: (a, t, o, p) => a.noise(t, o, { f: 1700 * p, f2: 4200 * p, q: 1.6, a: 0.018, d: 0.07, v: 0.34 }),
  swingHeavy: (a, t, o, p) => {
    a.noise(t, o, { f: 260 * p, f2: 1250 * p, q: 1.1, a: 0.06, d: 0.2, v: 0.75 });
    a.tone(t, o, { f: 90 * p, f2: 52, a: 0.04, d: 0.18, v: 0.25 });
  },
  enemySwing: (a, t, o, p) => a.noise(t, o, { f: 600 * p, f2: 1700 * p, q: 1.1, a: 0.03, d: 0.12, v: 0.36 }),
  // impacts
  hit: (a, t, o, p) => {
    a.noise(t, o, { type: 'lowpass', f: 2600 * p, f2: 300, d: 0.09, v: 0.75 });
    a.tone(t, o, { type: 'triangle', f: 190 * p, f2: 62, d: 0.12, v: 0.7 });
    a.noise(t, o, { type: 'highpass', f: 4200, d: 0.035, v: 0.25 });
  },
  hitHeavy: (a, t, o, p) => {
    a.noise(t, o, { type: 'lowpass', f: 3200 * p, f2: 160, d: 0.17, v: 0.95 });
    a.tone(t, o, { type: 'triangle', f: 150 * p, f2: 38, d: 0.26, v: 1 });
    a.noise(t, o, { type: 'highpass', f: 3000, d: 0.05, v: 0.35 });
  },
  crit: (a, t, o, p) => {
    a.metal(t, o, 1150 * p, 0.22, 0.16);
    a.tone(t, o, { type: 'square', f: 210 * p, f2: 60, d: 0.1, v: 0.2 });
  },
  block: (a, t, o, p) => {
    a.metal(t, o, 420 * p, 0.2, 0.3);
    a.noise(t, o, { f: 2200, d: 0.05, v: 0.5 });
  },
  shield: (a, t, o, p) => {
    a.metal(t, o, 260 * p, 0.16, 0.32);
    a.noise(t, o, { type: 'lowpass', f: 1500, f2: 300, d: 0.09, v: 0.6 });
  },
  shieldBreak: (a, t, o, p) => {
    a.noise(t, o, { type: 'lowpass', f: 5000, f2: 200, d: 0.4, v: 1 });
    a.metal(t, o, 180 * p, 0.6, 0.45);
    for (let i = 0; i < 5; i++) a.noise(t + 0.05 + i * 0.045, o, { f: 900 + Math.random() * 2200, q: 5, d: 0.05, v: 0.4 });
  },
  parry: (a, t, o, p) => {
    a.metal(t, o, 1480 * p, 0.95, 0.42, [1, 1.5, 2.76, 4.07, 5.4]);
    a.noise(t, o, { type: 'highpass', f: 5200, d: 0.07, v: 0.6 });
    a.tone(t, o, { f: 110, f2: 45, d: 0.24, v: 0.6 });
  },
  guardBreak: (a, t, o) => {
    a.metal(t, o, 190, 0.5, 0.5);
    a.tone(t, o, { type: 'sawtooth', f: 240, f2: 45, d: 0.34, v: 0.35 });
    a.noise(t, o, { type: 'lowpass', f: 2600, f2: 180, d: 0.3, v: 0.8 });
  },
  hurt: (a, t, o, p) => {
    a.noise(t, o, { type: 'lowpass', f: 1500, f2: 200, d: 0.16, v: 0.9 });
    a.tone(t, o, { type: 'triangle', f: 230 * p, f2: 88, d: 0.2, v: 0.6 });
    a.tone(t, o, { type: 'sawtooth', f: 165 * p, f2: 105, a: 0.01, d: 0.16, v: 0.14 });
  },
  dodge: (a, t, o, p) => a.noise(t, o, { f: 480 * p, f2: 1500 * p, q: 0.7, a: 0.04, d: 0.2, v: 0.4 }),
  perfect: (a, t, o) => [880, 1318, 1760].forEach((f, i) => a.tone(t + i * 0.045, o, { f, d: 0.35, v: 0.16 })),
  charge: (a, t, o) => a.tone(t, o, { type: 'triangle', f: 90, f2: 280, a: 0.5, d: 0.35, v: 0.18 }),
  chargeFull: (a, t, o) => {
    a.metal(t, o, 720, 0.5, 0.25);
    a.tone(t, o, { f: 360, f2: 720, d: 0.22, v: 0.2 });
  },
  slam: (a, t, o, p) => {
    a.tone(t, o, { f: 120 * p, f2: 28, d: 0.5, v: 1.1 });
    a.noise(t, o, { type: 'lowpass', f: 1900, f2: 90, d: 0.42, v: 1 });
  },
  step: (a, t, o, p) => a.noise(t, o, { type: 'lowpass', f: 620 * p, f2: 180, d: 0.055, v: 0.17 }),
  stepHard: (a, t, o, p) => a.noise(t, o, { type: 'bandpass', f: 980 * p, f2: 300, q: 1.4, d: 0.045, v: 0.2 }),
  // enemies
  alert: (a, t, o, p) => a.tone(t, o, { type: 'sawtooth', f: 300 * p, f2: 480 * p, a: 0.02, d: 0.13, v: 0.12 }),
  windup: (a, t, o, p) => a.tone(t, o, { type: 'triangle', f: 520 * p, f2: 700 * p, a: 0.02, d: 0.12, v: 0.12 }),
  danger: (a, t, o) => {
    a.tone(t, o, { type: 'square', f: 233, d: 0.24, v: 0.12 });
    a.tone(t, o, { type: 'square', f: 247, d: 0.24, v: 0.12 });
    a.tone(t + 0.02, o, { f: 1400, f2: 900, d: 0.18, v: 0.12 });
  },
  gurgle: (a, t, o, p) => {
    for (let i = 0; i < 4; i++) a.tone(t + i * 0.05, o, { type: 'sawtooth', f: (95 + Math.random() * 45) * p, f2: 70 * p, d: 0.07, v: 0.2 });
    a.noise(t, o, { f: 480 * p, q: 4, a: 0.05, d: 0.2, v: 0.25 });
  },
  rumble: (a, t, o, p) => {
    a.noise(t, o, { type: 'lowpass', f: 160 * p, f2: 420 * p, a: 0.25, d: 0.75, v: 1 });
    a.tone(t, o, { type: 'sawtooth', f: 38 * p, f2: 54 * p, a: 0.2, d: 0.7, v: 0.35 });
    for (let i = 0; i < 5; i++) a.noise(t + 0.15 + i * 0.11, o, { f: (360 + Math.random() * 500) * p, q: 9, d: 0.05, v: 0.4 });
  },
  chitter: (a, t, o, p) => {
    for (let i = 0; i < 5; i++) a.noise(t + i * 0.034, o, { f: (2300 + Math.random() * 900) * p, q: 7, d: 0.02, v: 0.42 });
  },
  growl: (a, t, o, p) => {
    a.tone(t, o, { type: 'sawtooth', f: 92 * p, f2: 128 * p, a: 0.06, d: 0.32, v: 0.24 });
    a.noise(t, o, { f: 300 * p, q: 2, a: 0.05, d: 0.3, v: 0.32 });
  },
  creak: (a, t, o, p) => {
    for (let i = 0; i < 6; i++) a.noise(t + i * 0.05, o, { f: (520 + i * 70) * p, q: 13, d: 0.045, v: 2.2 });
  },
  whisper: (a, t, o, p) => {
    a.noise(t, o, { f: 3100 * p, f2: 1500 * p, q: 3, a: 0.12, d: 0.26, v: 0.26 });
    a.tone(t, o, { f: 196 * p, f2: 174 * p, a: 0.08, d: 0.3, v: 0.14 });
  },
  roar: (a, t, o, p) => {
    a.tone(t, o, { type: 'sawtooth', f: 72 * p, f2: 46 * p, a: 0.12, d: 1.2, v: 0.5 });
    a.tone(t, o, { type: 'sawtooth', f: 75 * p, f2: 49 * p, a: 0.12, d: 1.2, v: 0.4, detune: 24 });
    a.noise(t, o, { type: 'lowpass', f: 900, f2: 200, a: 0.12, d: 1.1, v: 0.7 });
  },
  kill: (a, t, o, p) => {
    a.noise(t, o, { type: 'lowpass', f: 1200, f2: 90, d: 0.35, v: 0.6 });
    a.tone(t, o, { type: 'triangle', f: 160 * p, f2: 36, d: 0.4, v: 0.45 });
  },
  shoot: (a, t, o, p) => {
    a.tone(t, o, { type: 'triangle', f: 340 * p, f2: 120, d: 0.1, v: 0.4 });
    a.noise(t, o, { f: 1900 * p, f2: 800, q: 1, d: 0.13, v: 0.4 });
  },
  gun: (a, t, o) => {
    a.noise(t, o, { type: 'lowpass', f: 6000, f2: 200, d: 0.3, v: 1.1 });
    a.tone(t, o, { f: 140, f2: 36, d: 0.24, v: 0.9 });
  },
  splash: (a, t, o, p) => {
    a.noise(t, o, { type: 'bandpass', f: 800 * p, f2: 2400, q: 0.6, a: 0.01, d: 0.4, v: 0.75 });
    a.tone(t, o, { f: 130, f2: 50, d: 0.22, v: 0.4 });
  },
  root: (a, t, o, p) => {
    a.noise(t, o, { type: 'lowpass', f: 700 * p, f2: 130, d: 0.24, v: 0.9 });
    a.noise(t + 0.02, o, { f: 1300, q: 6, d: 0.05, v: 0.4 });
  },
  shadow: (a, t, o, p) => {
    a.tone(t, o, { type: 'sawtooth', f: 70 * p, f2: 180 * p, a: 0.05, d: 0.25, v: 0.24 });
    a.noise(t, o, { f: 2400, f2: 600, q: 2, d: 0.3, v: 0.35 });
  },
  light: (a, t, o, p) => {
    a.metal(t, o, 620 * p, 0.5, 0.22);
    a.noise(t, o, { type: 'highpass', f: 2600, d: 0.22, v: 0.35 });
    a.tone(t, o, { f: 150, f2: 48, d: 0.25, v: 0.5 });
  },
  spikes: (a, t, o) => {
    a.metal(t, o, 520, 0.12, 0.25);
    a.noise(t, o, { f: 3000, f2: 1200, d: 0.09, v: 0.45 });
  },
  flame: (a, t, o) => a.noise(t, o, { type: 'lowpass', f: 700, f2: 1600, a: 0.08, d: 0.5, v: 0.55 }),
  zap: (a, t, o, p) => {
    for (let i = 0; i < 4; i++) a.noise(t + i * 0.025, o, { type: 'highpass', f: 2600 + Math.random() * 3000, d: 0.03, v: 0.6 });
    a.tone(t, o, { type: 'sawtooth', f: 900 * p, f2: 90, d: 0.12, v: 0.25 });
  },
  freeze: (a, t, o) => [2093, 2637, 3136, 3951].forEach((f, i) => a.tone(t + i * 0.03, o, { type: 'triangle', f, d: 0.4, v: 0.1 })),
  // skills
  whirlwind: (a, t, o) => a.noise(t, o, { f: 500, f2: 1700, q: 0.8, a: 0.3, d: 0.8, v: 0.55 }),
  waterDash: (a, t, o) => a.noise(t, o, { f: 650, f2: 2900, q: 0.7, a: 0.03, d: 0.36, v: 0.85 }),
  waveSlash: (a, t, o) => {
    a.noise(t, o, { f: 900, f2: 3200, q: 0.8, a: 0.05, d: 0.4, v: 0.7 });
    a.tone(t, o, { f: 300, f2: 620, d: 0.24, v: 0.2 });
  },
  timeSlow: (a, t, o) => {
    a.tone(t, o, { type: 'sine', f: 880, f2: 110, d: 1.2, v: 0.35 });
    a.tone(t, o, { type: 'triangle', f: 1320, f2: 165, d: 1.2, v: 0.15 });
  },
  wardShell: (a, t, o) => {
    a.metal(t, o, 392, 1, 0.3, [1, 1.5, 2, 3]);
  },
  shock: (a, t, o) => {
    a.tone(t, o, { f: 180, f2: 42, d: 0.36, v: 0.8 });
    a.noise(t, o, { f: 1200, f2: 300, q: 0.6, d: 0.3, v: 0.6 });
  },
  // rewards and world
  gold: (a, t, o, p) => [1568, 2093].forEach((f, i) => a.tone(t + i * 0.04, o, { type: 'triangle', f: f * p, d: 0.12, v: 0.13 })),
  loot: (a, t, o) => [659, 988, 1318].forEach((f, i) => a.tone(t + i * 0.06, o, { type: 'triangle', f, d: 0.22, v: 0.17 })),
  chest: (a, t, o) => {
    a.noise(t, o, { f: 500, q: 8, d: 0.12, v: 0.5 });
    [523, 659, 784, 1046].forEach((f, i) => a.tone(t + 0.12 + i * 0.085, o, { type: 'triangle', f, d: 0.42, v: 0.2 }));
  },
  door: (a, t, o) => {
    for (let i = 0; i < 7; i++) a.noise(t + i * 0.06, o, { f: 300 + i * 36, q: 11, d: 0.06, v: 0.5 });
    a.tone(t + 0.42, o, { f: 95, f2: 40, d: 0.22, v: 0.6 });
  },
  lamp: (a, t, o) => {
    a.noise(t, o, { type: 'lowpass', f: 500, f2: 2200, a: 0.1, d: 0.5, v: 0.4 });
    [392, 523, 659, 784].forEach((f, i) => a.tone(t + i * 0.12, o, { f, a: 0.03, d: 1.1, v: 0.17 }));
  },
  heal: (a, t, o) => [523, 784, 1046].forEach((f, i) => a.tone(t + i * 0.07, o, { f, a: 0.02, d: 0.4, v: 0.15 })),
  drink: (a, t, o) => [0, 0.14, 0.28].forEach((d) => a.tone(t + d, o, { f: 300, f2: 560, d: 0.07, v: 0.24 })),
  levelUp: (a, t, o) => [392, 494, 587, 784, 988].forEach((f, i) => {
    a.tone(t + i * 0.085, o, { type: 'triangle', f, d: 0.75, v: 0.2 });
    a.tone(t + i * 0.085, o, { f: f * 2, d: 0.5, v: 0.08 });
  }),
  bell: (a, t, o, p) => a.metal(t, o, 262 * p, 2.4, 0.5, [1, 2, 2.4, 3, 4.5, 5.33]),
  press: (a, t, o, p) => a.tone(t, o, { type: 'triangle', f: 440 * p, d: 0.4, v: 0.25 }),
  wrong: (a, t, o) => {
    a.tone(t, o, { type: 'sawtooth', f: 155, f2: 98, d: 0.4, v: 0.25 });
    a.tone(t, o, { type: 'sawtooth', f: 164, f2: 104, d: 0.4, v: 0.25 });
  },
  solved: (a, t, o) => [392, 523, 659, 784, 1046].forEach((f, i) => a.tone(t + i * 0.1, o, { type: 'triangle', f, d: 0.8, v: 0.2 })),
  death: (a, t, o) => {
    [220, 207, 164, 110].forEach((f, i) => a.tone(t + i * 0.3, o, { type: 'triangle', f, a: 0.03, d: 1.1, v: 0.28 }));
    a.noise(t, o, { type: 'lowpass', f: 700, f2: 60, d: 1.6, v: 0.6 });
  },
  bossDown: (a, t, o) => {
    a.tone(t, o, { f: 90, f2: 24, d: 1.6, v: 1 });
    a.noise(t, o, { type: 'lowpass', f: 3000, f2: 60, d: 1.8, v: 0.8 });
    [261, 329, 392, 523, 659].forEach((f, i) => a.tone(t + 0.7 + i * 0.14, o, { type: 'triangle', f, a: 0.02, d: 1.6, v: 0.2 }));
  },
  hammer: (a, t, o) => [0, 0.32, 0.64].forEach((d, i) => {
    a.metal(t + d, o, 620 + i * 40, 0.35, 0.36);
    a.noise(t + d, o, { f: 2600, d: 0.04, v: 0.5 });
  }),
  swap: (a, t, o) => a.noise(t, o, { f: 2400, f2: 5200, q: 3, a: 0.02, d: 0.13, v: 0.35 }),
  denied: (a, t, o) => a.tone(t, o, { type: 'square', f: 150, f2: 115, d: 0.11, v: 0.11 }),
  // menus
  uiMove: (a, t, o) => a.tone(t, o, { type: 'triangle', f: 620, d: 0.04, v: 0.1 }),
  none: () => {},
  forge: (a, t, o) => [0, 0.26, 0.52].forEach((d, i) => {
    a.tone(t + d, o, { type: 'square', f: 1180 + i * 60, f2: 1100, d: 0.34, v: 0.07 });
    a.tone(t + d, o, { type: 'triangle', f: 2710 + i * 90, d: 0.5, v: 0.12 });
    a.noise(t + d, o, { f: 3200, q: 0.8, d: 0.07, v: 0.4 });
  }),
  buy: (a, t, o) => [1320, 1760, 1480, 1980].forEach((f, i) => a.tone(t + i * 0.055, o, { type: 'triangle', f, d: 0.12, v: 0.1 })),
  uiOk: (a, t, o) => [660, 990].forEach((f, i) => a.tone(t + i * 0.035, o, { type: 'triangle', f, d: 0.09, v: 0.13 })),
  uiBack: (a, t, o) => [560, 400].forEach((f, i) => a.tone(t + i * 0.035, o, { type: 'triangle', f, d: 0.08, v: 0.12 })),
  uiOpen: (a, t, o) => a.noise(t, o, { f: 1300, f2: 3000, q: 1, a: 0.02, d: 0.12, v: 0.16 }),
  page: (a, t, o) => a.noise(t, o, { f: 2800, f2: 1300, q: 0.8, a: 0.03, d: 0.16, v: 0.24 }),
  title: (a, t, o) => [196, 294, 392].forEach((f) => a.tone(t, o, { f, a: 0.4, d: 2.4, v: 0.13 })),
};
