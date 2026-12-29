interface Track {
  bpm: number;
  /** MIDI root of the scale. */
  root: number;
  scale: number[];
  /** Chords as scale degrees; one per bar. */
  chords: number[][];
  pad: { type: OscillatorType; cutoff: number; v: number };
  /** Melody pattern in eighths: scale degrees or null for rest. One line per bar, chosen in order. */
  lead: (number | null)[][];
  leadVoice: 'pluck' | 'bell' | 'flute' | 'organ' | 'horn' | 'harp' | 'reed' | 'chime' | 'choir';
  /** The drum pattern in a fight. The usual one when left out. */
  beat?: 'march' | 'tribal' | 'clank' | 'gallop' | 'slow';
  leadV: number;
  bass: (number | null)[];
  /** 0 = always calm, 1 = always full drums. */
  floor: number;
  ambience: 'sea' | 'wind' | 'night' | 'cave' | 'none';
}

const MINOR = [0, 2, 3, 5, 7, 8, 10];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const _ = null;

export const TRACKS: Record<string, Track> = {
  title: {
    bpm: 60, root: 45, scale: MINOR, chords: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
    pad: { type: 'sawtooth', cutoff: 620, v: 0.1 }, lead: [[4, _, _, 7, _, 6, 4, _], [_, _, 5, _, _, 4, 2, _], [3, _, _, 5, _, 7, _, _], [6, _, 4, _, _, _, _, _]],
    leadVoice: 'bell', leadV: 0.13, bass: [0, _, _, _, _, _, _, _], floor: 0, ambience: 'sea',
  },
  shore: {
    bpm: 84, root: 45, scale: DORIAN, chords: [[0, 2, 4], [6, 8, 10], [3, 5, 7], [0, 2, 4]],
    pad: { type: 'sawtooth', cutoff: 560, v: 0.075 }, lead: [[7, _, 4, _, 5, _, _, _], [_, 6, _, 4, _, _, 3, _], [5, _, 7, _, 9, _, 7, _], [4, _, _, _, 2, _, 0, _]],
    leadVoice: 'pluck', leadV: 0.13, bass: [0, _, _, 0, _, _, 4, _], floor: 0, ambience: 'sea',
  },
  galleon: {
    bpm: 72, root: 40, scale: PHRYGIAN, chords: [[0, 2, 4], [0, 2, 4], [1, 3, 5], [0, 2, 4]],
    pad: { type: 'sawtooth', cutoff: 380, v: 0.09 }, lead: [[7, _, _, _, _, 8, _, _], [_, _, 4, _, _, _, _, _], [_, 5, _, _, 8, _, _, _], [_, _, _, _, 2, _, _, _]],
    leadVoice: 'organ', beat: 'march', leadV: 0.09, bass: [0, _, _, _, 0, _, _, _], floor: 0, ambience: 'cave',
  },
  village: {
    bpm: 92, root: 50, scale: MAJOR, chords: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
    pad: { type: 'triangle', cutoff: 1100, v: 0.1 }, lead: [[4, _, 7, 6, _, 4, _, 2], [_, 4, _, 5, 7, _, _, _], [9, _, 7, _, 5, _, 4, _], [6, _, 4, _, 2, _, _, _]],
    leadVoice: 'flute', leadV: 0.085, bass: [0, _, 4, _, 2, _, 4, _], floor: 0, ambience: 'sea',
  },
  forest: {
    bpm: 78, root: 43, scale: MINOR, chords: [[0, 2, 4], [3, 5, 7], [5, 7, 9], [1, 3, 5]],
    pad: { type: 'sawtooth', cutoff: 480, v: 0.075 }, lead: [[_, _, 9, _, 7, _, _, _], [8, _, _, 7, _, 5, _, _], [_, 4, _, _, 7, _, 9, _], [_, _, 6, _, _, 4, _, _]],
    leadVoice: 'reed', beat: 'tribal', leadV: 0.075, bass: [0, _, _, _, 4, _, _, _], floor: 0, ambience: 'night',
  },
  hollow: {
    bpm: 66, root: 38, scale: PHRYGIAN, chords: [[0, 2, 4], [5, 7, 9], [1, 3, 5], [0, 2, 4]],
    pad: { type: 'sawtooth', cutoff: 360, v: 0.095 }, lead: [[_, _, _, 9, _, _, 8, _], [_, _, 7, _, _, _, _, _], [5, _, _, _, 8, _, _, _], [_, _, _, _, _, 4, _, _]],
    leadVoice: 'horn', beat: 'tribal', leadV: 0.085, bass: [0, _, _, 1, _, _, 0, _], floor: 0, ambience: 'cave',
  },
  lighthouse: {
    bpm: 70, root: 41, scale: MINOR, chords: [[0, 2, 4], [5, 7, 9], [2, 4, 6], [4, 6, 8]],
    pad: { type: 'sawtooth', cutoff: 520, v: 0.09 }, lead: [[7, _, _, _, 6, _, 4, _], [_, _, 5, _, _, _, 7, _], [9, _, _, 8, _, _, 6, _], [_, 4, _, _, _, _, _, _]],
    leadVoice: 'bell', beat: 'clank', leadV: 0.11, bass: [0, _, _, _, 0, _, _, _], floor: 0, ambience: 'wind',
  },
  stair: {
    bpm: 76, root: 38, scale: MINOR, chords: [[0, 2, 4], [0, 3, 5], [5, 7, 9], [4, 6, 8]],
    pad: { type: 'sawtooth', cutoff: 420, v: 0.09 }, lead: [[0, 4, 7, 9, 7, 4, _, _], [0, 5, 7, 10, 7, 5, _, _], [5, 7, 9, 12, 9, 7, _, _], [4, 6, 8, 11, 8, 6, _, _]],
    leadVoice: 'harp', beat: 'gallop', leadV: 0.075, bass: [0, _, _, _, _, _, 0, _], floor: 0, ambience: 'wind',
  },
  gullrock: {
    bpm: 88, root: 48, scale: DORIAN, chords: [[0, 2, 4], [3, 5, 7], [6, 8, 10], [0, 2, 4]],
    pad: { type: 'triangle', cutoff: 1000, v: 0.1 }, lead: [[7, _, 9, 7, _, 4, _, _], [5, _, 7, _, 9, _, _, _], [8, _, 6, _, 4, _, 6, _], [4, _, 2, _, 0, _, _, _]],
    leadVoice: 'reed', beat: 'march', leadV: 0.08, bass: [0, _, _, 4, _, _, 2, _], floor: 0, ambience: 'sea',
  },
  reach: {
    bpm: 64, root: 43, scale: DORIAN, chords: [[0, 2, 4], [4, 6, 8], [3, 5, 7], [0, 4, 7]],
    pad: { type: 'sawtooth', cutoff: 640, v: 0.08 }, lead: [[11, _, _, _, 9, _, _, _], [_, _, 8, _, _, _, 11, _], [10, _, _, 7, _, _, _, _], [_, _, _, _, 9, _, 7, _]],
    leadVoice: 'chime', beat: 'slow', leadV: 0.1, bass: [0, _, _, _, _, _, 0, _], floor: 0, ambience: 'wind',
  },
  icehold: {
    bpm: 68, root: 39, scale: MINOR, chords: [[0, 2, 4], [5, 7, 9], [0, 3, 5], [4, 6, 8]],
    pad: { type: 'sawtooth', cutoff: 400, v: 0.09 }, lead: [[_, _, 11, _, _, _, 9, _], [_, _, _, _, 12, _, _, _], [7, _, _, 10, _, _, _, _], [_, _, 8, _, _, _, 6, _]],
    leadVoice: 'chime', beat: 'clank', leadV: 0.09, bass: [0, _, _, _, 0, _, _, _], floor: 0, ambience: 'cave',
  },
  vael: {
    bpm: 72, root: 42, scale: MINOR, chords: [[0, 2, 4, 6], [3, 5, 7], [5, 7, 9], [4, 6, 8]],
    pad: { type: 'triangle', cutoff: 820, v: 0.13 }, lead: [[7, _, 8, _, 9, _, _, _], [11, _, 9, _, 7, _, _, _], [12, _, 11, _, 9, _, 7, _], [8, _, _, _, 6, _, _, _]],
    leadVoice: 'choir', beat: 'slow', leadV: 0.085, bass: [0, _, _, _, 4, _, _, _], floor: 0, ambience: 'cave',
  },
  boss: {
    bpm: 132, root: 40, scale: PHRYGIAN, chords: [[0, 2, 4], [1, 3, 5], [0, 2, 4], [5, 7, 9]],
    pad: { type: 'sawtooth', cutoff: 780, v: 0.075 }, lead: [[7, _, 8, 7, _, 5, 4, _], [8, _, 9, 8, _, 7, 5, _], [7, 7, _, 11, _, 9, 8, _], [9, _, 8, _, 7, _, 4, _]],
    leadVoice: 'pluck', leadV: 0.13, bass: [0, 0, _, 0, 0, _, 0, 1], floor: 1, ambience: 'none',
  },
  keeper: {
    bpm: 120, root: 38, scale: MINOR, chords: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
    pad: { type: 'sawtooth', cutoff: 900, v: 0.085 }, lead: [[7, _, 4, 7, 9, _, 8, 7], [9, _, 7, _, 5, 7, _, _], [10, _, 9, 7, _, 5, 7, _], [8, _, 6, _, 4, _, 6, 8]],
    leadVoice: 'bell', leadV: 0.14, bass: [0, 0, _, 0, _, 0, 0, _], floor: 1, ambience: 'wind',
  },
  pit: {
    bpm: 108, root: 43, scale: PHRYGIAN, chords: [[0, 2, 4], [1, 3, 5], [3, 5, 7], [0, 2, 4]],
    pad: { type: 'sawtooth', cutoff: 700, v: 0.07 }, lead: [[0, _, 4, _, 5, 4, _, _], [1, _, 5, _, 7, _, _, _], [3, 3, _, 7, _, 5, _, _], [4, _, 1, _, 0, _, _, _]],
    leadVoice: 'horn', beat: 'tribal', leadV: 0.1, bass: [0, _, 0, _, 0, _, _, 1], floor: 0.6, ambience: 'wind',
  },
  ending: {
    bpm: 58, root: 45, scale: MAJOR, chords: [[0, 2, 4], [4, 6, 8], [5, 7, 9], [3, 5, 7]],
    pad: { type: 'triangle', cutoff: 1300, v: 0.12 }, lead: [[7, _, 9, _, 11, _, _, _], [10, _, 8, _, 6, _, _, _], [9, _, 7, _, 5, _, 4, _], [5, _, 7, _, _, _, _, _]],
    leadVoice: 'bell', leadV: 0.13, bass: [0, _, _, _, 4, _, _, _], floor: 0, ambience: 'sea',
  },
};

/** A boss theme is the usual fight music with its own key, speed, tune, instrument and beat. */
function fight(change: Partial<Track>): Track {
  return { ...TRACKS.boss, ...change };
}

Object.assign(TRACKS, {
  captain: fight({ bpm: 116, root: 40, beat: 'march', leadVoice: 'organ', leadV: 0.085, lead: [[0, _, 4, _, 7, _, 8, 7], [5, _, _, 4, _, 1, _, _], [0, _, 4, _, 7, _, 11, _], [9, _, 8, _, 7, _, _, _]] }),
  mother: fight({ bpm: 108, root: 38, scale: MINOR, beat: 'tribal', leadVoice: 'horn', leadV: 0.11, ambience: 'night', lead: [[0, _, _, 2, _, _, 3, _], [5, _, _, _, 3, _, 2, _], [7, _, _, 8, _, _, 7, _], [5, _, 3, _, 2, _, _, _]] }),
  yrsa: fight({ bpm: 144, root: 39, scale: MINOR, beat: 'gallop', leadVoice: 'chime', leadV: 0.1, ambience: 'wind', lead: [[11, _, 9, _, 7, _, 9, _], [12, _, _, 11, _, 9, _, _], [14, _, 12, _, 11, _, 9, 11], [7, _, _, _, 9, _, _, _]] }),
  ilvane: fight({ bpm: 100, root: 42, scale: MINOR, beat: 'slow', leadVoice: 'choir', leadV: 0.12, ambience: 'cave', chords: [[0, 2, 4, 6], [3, 5, 7], [5, 7, 9], [4, 6, 8]], lead: [[7, _, _, _, 9, _, 11, _], [12, _, _, _, 11, _, 9, _], [14, _, _, 12, _, _, 11, _], [9, _, 8, _, 7, _, _, _]] }),
  wrecker: fight({ bpm: 150, root: 43, scale: DORIAN, beat: 'march', leadVoice: 'reed', leadV: 0.09, ambience: 'sea', lead: [[7, 9, 11, _, 9, 7, 4, _], [6, 8, 10, _, 8, 6, 3, _], [7, 9, 11, 12, 11, 9, 7, _], [6, _, 4, _, 0, _, 4, _]] }),
  huntress: fight({ bpm: 138, root: 45, scale: DORIAN, beat: 'gallop', leadVoice: 'harp', leadV: 0.11, ambience: 'night', lead: [[0, 4, 7, 4, 9, 7, 4, _], [3, 7, 10, 7, 9, 7, 3, _], [0, 4, 7, 11, 9, 7, 4, _], [6, _, 8, _, 7, _, _, _]] }),
});

/** Small generative sequencer. A calm layer always plays; drums and bass fade in with danger. */
export class Music {
  intensity = 0;
  private level = 0;
  private track: Track | null = null;
  private name = '';
  private bus: GainNode;
  private hot: GainNode;
  private next = 0;
  private step = 0;
  private wash: { src: AudioBufferSourceNode; gain: GainNode; lfo: OscillatorNode } | null = null;
  private readonly echo: DelayNode;

  constructor(
    private readonly c: AudioContext,
    private readonly out: AudioNode,
    private readonly noise: AudioBuffer,
  ) {
    this.bus = c.createGain();
    this.bus.connect(out);
    this.hot = c.createGain();
    this.hot.gain.value = 0;
    this.hot.connect(out);
    this.echo = c.createDelay(1);
    this.echo.delayTime.value = 0.36;
    const fb = c.createGain();
    fb.gain.value = 0.36;
    const wet = c.createGain();
    wet.gain.value = 0.3;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2200;
    this.echo.connect(lp).connect(fb).connect(this.echo);
    lp.connect(wet).connect(out);
  }

  play(name: string): void {
    if (name === this.name) return;
    this.name = name;
    const t = this.c.currentTime;
    const old = this.bus;
    old.gain.cancelScheduledValues(t);
    old.gain.setTargetAtTime(0, t, 0.5);
    setTimeout(() => old.disconnect(), 5000);
    this.bus = this.c.createGain();
    this.bus.gain.setValueAtTime(0.0001, t);
    this.bus.gain.setTargetAtTime(1, t + 0.3, 0.8);
    this.bus.connect(this.out);
    this.track = TRACKS[name] ?? null;
    this.step = 0;
    this.next = t + 0.5;
    this.ambience(this.track?.ambience ?? 'none');
  }

  private ambience(kind: Track['ambience']): void {
    const { c } = this;
    const t = c.currentTime;
    if (this.wash) {
      const w = this.wash;
      w.gain.gain.setTargetAtTime(0, t, 0.6);
      w.src.stop(t + 4);
      w.lfo.stop(t + 4);
      this.wash = null;
    }
    if (kind === 'none') return;
    const cfg = { sea: [520, 0.6, 0.1, 0.075, 0.05], wind: [420, 2.2, 0.07, 0.07, 0.045], night: [2600, 5, 0.24, 0.016, 0.008], cave: [170, 0.8, 0.05, 0.14, 0.05] }[kind];
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = kind === 'cave' || kind === 'sea' ? 'lowpass' : 'bandpass';
    f.frequency.value = cfg[0];
    f.Q.value = cfg[1];
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.setTargetAtTime(cfg[3], t, 1.2);
    const lfo = c.createOscillator();
    lfo.frequency.value = cfg[2];
    const depth = c.createGain();
    depth.gain.value = cfg[4];
    lfo.connect(depth).connect(gain.gain);
    src.connect(f).connect(gain).connect(this.out);
    src.start();
    lfo.start();
    this.wash = { src, gain, lfo };
  }

  update(): void {
    const k = this.track;
    if (!k || this.c.state !== 'running') return;
    const now = this.c.currentTime;
    const want = Math.max(k.floor, this.intensity);
    this.level += (want - this.level) * 0.03;
    this.hot.gain.setTargetAtTime(this.level, now, 0.1);
    const eighth = 30 / k.bpm;
    if (this.next < now - 0.5) this.next = now + 0.05;
    while (this.next < now + 0.25) {
      this.eighth(k, this.step, this.next, eighth);
      this.next += eighth;
      this.step++;
    }
  }

  private freq(k: Track, degree: number, octave = 0): number {
    const n = k.scale.length;
    const midi = k.root + k.scale[((degree % n) + n) % n] + 12 * (Math.floor(degree / n) + octave);
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  private eighth(k: Track, step: number, t: number, e: number): void {
    const bar = Math.floor(step / 8);
    const i = step % 8;
    const chord = k.chords[bar % k.chords.length];
    if (i === 0) for (const d of chord) this.pad(k, this.freq(k, d, 1), t, e * 8);
    // Phrases rest every other cycle so the loop does not wear out.
    const phrase = Math.floor(bar / 4) % 3;
    const line = k.lead[bar % k.lead.length];
    const n = line[i];
    if (n !== null && phrase !== 2) this.lead(k, this.freq(k, n, phrase === 1 && k.floor === 0 ? 1 : 2), t, e);
    const b = k.bass[i];
    if (b !== null) this.bass(this.freq(k, chord[0] + b, 0), t, e * 1.4, i === 0 ? this.bus : k.floor ? this.hot : this.bus);
    if (this.level > 0.02) this.drums(k, i, bar, t, e);
  }

  private pad(k: Track, f: number, t: number, len: number): void {
    const { c } = this;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(k.pad.v, t + len * 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + len * 1.15);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(k.pad.cutoff * 0.7, t);
    lp.frequency.linearRampToValueAtTime(k.pad.cutoff * 1.2, t + len * 0.5);
    lp.frequency.linearRampToValueAtTime(k.pad.cutoff * 0.7, t + len);
    lp.connect(g).connect(this.bus);
    for (const d of [-7, 6]) {
      const o = c.createOscillator();
      o.type = k.pad.type;
      o.frequency.value = f;
      o.detune.value = d;
      o.connect(lp);
      o.start(t);
      o.stop(t + len * 1.2);
    }
  }

  private lead(k: Track, f: number, t: number, e: number): void {
    const { c } = this;
    const v = k.leadV * (0.85 + Math.random() * 0.3);
    const g = c.createGain();
    g.connect(this.bus);
    g.connect(this.echo);
    const osc = (type: OscillatorType, mul: number, amp: number, a: number, d: number, vib = 0): void => {
      const o = c.createOscillator();
      o.type = type;
      o.frequency.value = f * mul;
      const og = c.createGain();
      og.gain.setValueAtTime(0.0001, t);
      og.gain.linearRampToValueAtTime(amp * v, t + a);
      og.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
      if (vib) {
        const l = c.createOscillator();
        l.frequency.value = 5.2;
        const lg = c.createGain();
        lg.gain.value = vib;
        l.connect(lg).connect(o.detune);
        l.start(t);
        l.stop(t + a + d + 0.05);
      }
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + a + d + 0.05);
    };
    if (k.leadVoice === 'bell') {
      osc('sine', 1, 1, 0.004, 1.5);
      osc('sine', 2.76, 0.3, 0.002, 0.6);
      osc('sine', 5.4, 0.1, 0.002, 0.25);
    } else if (k.leadVoice === 'flute') {
      osc('sine', 1, 1, 0.07, e * 2.6, 14);
      osc('triangle', 2, 0.16, 0.07, e * 2, 14);
    } else if (k.leadVoice === 'organ') {
      osc('square', 1, 0.3, 0.03, e * 2);
      osc('sine', 2, 0.5, 0.03, e * 2);
      osc('sine', 0.5, 0.6, 0.03, e * 2.4);
    } else if (k.leadVoice === 'horn') {
      osc('sawtooth', 0.5, 0.45, 0.12, e * 3, 8);
      osc('triangle', 0.5, 0.8, 0.09, e * 3, 8);
    } else if (k.leadVoice === 'harp') {
      osc('sine', 1, 1, 0.002, 0.9);
      osc('triangle', 2, 0.35, 0.002, 0.35);
    } else if (k.leadVoice === 'reed') {
      // Two voices a little out of tune, like a squeezebox.
      osc('square', 1, 0.2, 0.04, e * 2.2);
      osc('square', 1.007, 0.2, 0.04, e * 2.2);
    } else if (k.leadVoice === 'chime') {
      osc('sine', 2, 0.8, 0.002, 2.2);
      osc('sine', 3.01, 0.35, 0.002, 1.4);
    } else if (k.leadVoice === 'choir') {
      osc('sine', 1, 0.8, 0.22, e * 4, 22);
      osc('sine', 1.005, 0.6, 0.28, e * 4, 18);
      osc('triangle', 0.5, 0.4, 0.3, e * 4, 12);
    } else {
      osc('triangle', 1, 1, 0.004, 0.5);
      osc('square', 1, 0.12, 0.003, 0.16);
    }
  }

  private bass(f: number, t: number, d: number, out: AudioNode): void {
    const { c } = this;
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.value = f;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.26, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + d + 0.05);
  }

  private drums(k: Track, i: number, bar: number, t: number, e: number): void {
    const { c } = this;
    const kick = (at: number, v: number): void => {
      const o = c.createOscillator();
      o.frequency.setValueAtTime(120, at);
      o.frequency.exponentialRampToValueAtTime(42, at + 0.13);
      const g = c.createGain();
      g.gain.setValueAtTime(v, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.24);
      o.connect(g).connect(this.hot);
      o.start(at);
      o.stop(at + 0.3);
    };
    const hiss = (at: number, f: number, d: number, v: number): void => {
      const s = c.createBufferSource();
      s.buffer = this.noise;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f;
      const g = c.createGain();
      g.gain.setValueAtTime(v, at);
      g.gain.exponentialRampToValueAtTime(0.0001, at + d);
      s.connect(bp).connect(g).connect(this.hot);
      s.start(at, Math.random());
      s.stop(at + d + 0.02);
    };
    if (k.beat === 'march') {
      // Kick on the beat and a rattling snare.
      if (i === 0 || i === 4) kick(t, 0.5);
      if (i === 2 || i === 6) hiss(t, 1800, 0.11, 0.34);
      if (i === 7) for (let j = 0; j < 2; j++) hiss(t + (j * e) / 2, 1800, 0.05, 0.18);
    } else if (k.beat === 'tribal') {
      // Drums only, no cymbals.
      if (i === 0 || i === 3 || i === 4) kick(t, 0.55);
      if (i === 2 || i === 5 || i === 7) hiss(t, 320, 0.2, 0.55);
    } else if (k.beat === 'clank') {
      if (i === 0 || (i === 5 && bar % 2)) kick(t, 0.5);
      if (i === 4) hiss(t, 3400, 0.3, 0.3);
      if (i % 2 === 0) hiss(t, 9000, 0.02, 0.1);
    } else if (k.beat === 'gallop') {
      if (i % 4 === 0 || i % 4 === 3) kick(t, 0.45);
      if (i === 2 || i === 6) hiss(t, 1500, 0.1, 0.3);
      hiss(t, 7500, 0.02, 0.09);
      hiss(t + e / 2, 7500, 0.02, 0.05);
    } else if (k.beat === 'slow') {
      if (i === 0) kick(t, 0.6);
      if (i === 4) hiss(t, 900, 0.35, 0.3);
    } else {
      if (i === 0 || i === 3 || (i === 6 && bar % 2)) kick(t, 0.5);
      if (i === 2 || i === 6) hiss(t, 1500, 0.13, 0.32);
      hiss(t, 7500, 0.03, i % 2 ? 0.07 : 0.12);
    }
    if (k.floor && i === 7 && bar % 4 === 3) for (let j = 0; j < 3; j++) kick(t + (j * e) / 3, 0.32);
  }
}
