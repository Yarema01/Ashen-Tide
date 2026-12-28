import { ARMORS, ITEMS, MATERIALS, RUNES } from './data/items';
import { QUESTS } from './data/quests';
import { SKILLS } from './data/skills';
import { WEAPONS } from './data/weapons';
import { DEFAULT_BINDINGS, type Bindings } from './input/input';
import { newProfile, SAVE_VERSION, type Profile } from './sim/profile';
import { fitSlots } from './sim/trade';
import { systemLang, type Lang } from './i18n';

export type QualityName = 'low' | 'medium' | 'high' | 'ultra';
export type DifficultyName = 'story' | 'normal' | 'hard';

export interface Settings {
  quality: QualityName;
  master: number;
  sfx: number;
  music: number;
  shake: number;
  numbers: boolean;
  bars: boolean;
  fps: boolean;
  difficulty: DifficultyName;
  lang: Lang;
  bindings: Bindings;
}

export const defaultSettings = (): Settings => ({
  quality: 'high', master: 0.8, sfx: 0.9, music: 0.6, shake: 1, numbers: true, bars: true, fps: false, difficulty: 'normal', lang: systemLang(),
  bindings: structuredClone(DEFAULT_BINDINGS),
});

export const DIFFICULTY: Record<DifficultyName, { name: string; desc: string; hp: number; dmg: number }> = {
  story: { name: 'Calm sea', desc: 'Enemies hit for half and fall sooner.', hp: 0.8, dmg: 0.5 },
  normal: { name: 'Rough sea', desc: 'The intended challenge.', hp: 1, dmg: 1 },
  hard: { name: 'Storm', desc: 'Enemies hit much harder and last longer.', hp: 1.2, dmg: 1.45 },
};

const SAVE_KEY = 'ashen-tide/save';
const SETTINGS_KEY = 'ashen-tide/settings';

/** The part of localStorage that is used, so tests can pass a plain object. */
export interface Store {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown, or: number, min = 0, max = Infinity): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : or);
const strings = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []);

function counts(v: unknown, known: Record<string, unknown>): Record<string, number> {
  const out: Record<string, number> = {};
  if (isObj(v)) for (const [k, n] of Object.entries(v)) if (k in known && typeof n === 'number' && n > 0) out[k] = Math.floor(n);
  return out;
}

/** Rebuilds a profile from untrusted text. Unknown ids are dropped; missing fields get defaults. Null when unusable. */
export function parseProfile(text: string | null): Profile | null {
  if (!text) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObj(raw) || typeof raw.version !== 'number' || raw.version > SAVE_VERSION) return null;
  const p = newProfile();
  p.level = Math.floor(num(raw.level, 1, 1, 30));
  p.xp = Math.floor(num(raw.xp, 0));
  p.points = Math.floor(num(raw.points, 0));
  p.gold = Math.floor(num(raw.gold, 0));
  p.skills = counts(raw.skills, SKILLS);
  p.materials = counts(raw.materials, MATERIALS);
  p.items = counts(raw.items, ITEMS);
  p.runes = counts(raw.runes, RUNES);
  p.tonic = typeof raw.tonic === 'string' && raw.tonic in ITEMS ? raw.tonic : null;
  if (Array.isArray(raw.slots)) p.slots = [0, 1, 2].map((i) => ((raw.slots as unknown[])[i] as string) ?? null).map((s) => (s && s in SKILLS && SKILLS[s].active ? s : null));
  if (Array.isArray(raw.weapons)) {
    const list = raw.weapons.filter(isObj).filter((w) => typeof w.id === 'string' && w.id in WEAPONS).map((w) => ({
      id: w.id as string,
      level: Math.floor(num(w.level, 0, 0, 10)),
      runes: Array.isArray(w.runes) && w.runes.length ? w.runes.slice(0, 3).map((r) => (typeof r === 'string' && r in RUNES ? r : null)) : [null],
    }));
    list.forEach(fitSlots);
    if (list.length) p.weapons = list;
  }
  if (Array.isArray(raw.equipped)) {
    const first = Math.floor(num(raw.equipped[0], 0));
    const a = first < p.weapons.length ? first : 0;
    const b = raw.equipped[1];
    p.equipped = [a, typeof b === 'number' && b < p.weapons.length && b !== a ? b : null];
  }
  p.hand = raw.hand === 1 && p.equipped[1] !== null ? 1 : 0;
  const armors = strings(raw.armors).filter((a) => a in ARMORS);
  if (armors.length) p.armors = armors;
  p.armor = typeof raw.armor === 'string' && p.armors.includes(raw.armor) ? raw.armor : p.armors[0];
  if (isObj(raw.flask)) p.flask = { max: num(raw.flask.max, 3, 1, 8), charges: num(raw.flask.charges, 3, 0, 8), potency: num(raw.flask.potency, 0, 0, 5) };
  p.keys = strings(raw.keys);
  p.flags = strings(raw.flags);
  p.lamps = strings(raw.lamps);
  p.notes = strings(raw.notes);
  p.tutorials = strings(raw.tutorials);
  p.quests = counts(raw.quests, QUESTS);
  if (isObj(raw.home) && typeof raw.home.level === 'string') p.home = { level: raw.home.level, lamp: String(raw.home.lamp ?? '') };
  if (isObj(raw.lost) && typeof raw.lost.level === 'string') p.lost = { level: raw.lost.level, x: num(raw.lost.x, 0), z: num(raw.lost.z, 0), gold: Math.floor(num(raw.lost.gold, 0)) };
  if (isObj(raw.stats)) p.stats = { kills: num(raw.stats.kills, 0), deaths: num(raw.stats.deaths, 0), parries: num(raw.stats.parries, 0), time: num(raw.stats.time, 0) };
  if (isObj(raw.explored)) for (const [k, v] of Object.entries(raw.explored)) if (typeof v === 'string') p.explored[k] = v;
  return p;
}

export class Saves {
  constructor(private readonly store: Store) {}

  load(): Profile | null {
    try {
      return parseProfile(this.store.getItem(SAVE_KEY));
    } catch {
      return null;
    }
  }

  /** False when the browser refuses, for example with storage disabled or full. */
  save(p: Profile): boolean {
    try {
      this.store.setItem(SAVE_KEY, JSON.stringify(p));
      return true;
    } catch {
      return false;
    }
  }

  erase(): void {
    try {
      this.store.removeItem(SAVE_KEY);
    } catch {
      /* nothing stored, nothing to erase */
    }
  }

  loadSettings(): Settings {
    const s = defaultSettings();
    try {
      const raw: unknown = JSON.parse(this.store.getItem(SETTINGS_KEY) ?? '{}');
      if (!isObj(raw)) return s;
      if (['low', 'medium', 'high', 'ultra'].includes(raw.quality as string)) s.quality = raw.quality as QualityName;
      if (['story', 'normal', 'hard'].includes(raw.difficulty as string)) s.difficulty = raw.difficulty as DifficultyName;
      if (raw.lang === 'en' || raw.lang === 'uk') s.lang = raw.lang;
      for (const k of ['master', 'sfx', 'music', 'shake'] as const) s[k] = num(raw[k], s[k], 0, 1);
      for (const k of ['numbers', 'bars', 'fps'] as const) if (typeof raw[k] === 'boolean') s[k] = raw[k];
      if (isObj(raw.bindings)) {
        for (const k of Object.keys(s.bindings) as (keyof Bindings)[]) {
          const list = strings(raw.bindings[k]);
          if (list.length) s.bindings[k] = list;
        }
      }
    } catch {
      /* unreadable settings fall back to defaults */
    }
    return s;
  }

  saveSettings(s: Settings): void {
    try {
      this.store.setItem(SETTINGS_KEY, JSON.stringify(s));
    } catch {
      /* settings then last for this visit only */
    }
  }
}
