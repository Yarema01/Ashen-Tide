import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { BESTIARY } from '../../src/data/bestiary';
import { DEEDS } from '../../src/data/deeds';
import { DYES } from '../../src/data/dyes';
import { ENEMIES } from '../../src/data/enemies';
import { FISH } from '../../src/data/fishing';
import { ARMORS, ITEMS, MATERIALS, RUNES } from '../../src/data/items';
import { LEVELS } from '../../src/data/levels';
import { QUEST_SCENES, QUESTS } from '../../src/data/quests';
import { SKILLS, TREES } from '../../src/data/skills';
import { ENDINGS, objective, SCENES, TALK, TUTORIALS } from '../../src/data/story';
import { UK } from '../../src/data/uk';
import { TEMPERS } from '../../src/data/shops';
import { WEAPONS } from '../../src/data/weapons';
import { fixed, getLang, plural, quote, setLang, tr } from '../../src/i18n';
import { DIFFICULTY } from '../../src/save';
import { newProfile } from '../../src/sim/profile';

/** Fields that hold something the player reads. */
const SHOWN = new Set(['name', 'title', 'subtitle', 'text', 'toast', 'label', 'blocked', 'desc', 'ranks', 'motto', 'role', 'line', 'intro', 'outro', 'who', 'ask', 'note', 'task', 'back', 'offer', 'yes', 'waiting', 'end']);
/** Fields with these names are read by nobody. */
const UNUSED = new Set(['role']);

function collect(o: unknown, out: Set<string>, shown = false): Set<string> {
  if (typeof o === 'string') {
    if (shown && /[A-Za-z]{2}/.test(o)) out.add(o);
  } else if (Array.isArray(o)) o.forEach((x) => collect(x, out, shown));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (!UNUSED.has(k)) collect(v, out, SHOWN.has(k));
  return out;
}

const difficultyNames = Object.values(DIFFICULTY).map((d) => ({ name: d.name }));
const texts = collect([BESTIARY, DEEDS, ENEMIES, ARMORS, ITEMS, MATERIALS, RUNES, LEVELS, QUESTS, QUEST_SCENES, SKILLS, TREES, ENDINGS, SCENES, TUTORIALS, WEAPONS, TEMPERS, FISH, DYES, difficultyNames], new Set());
for (const flags of [[], ['metWarden'], ['captain'], ['captain', 'mother'], ['captain', 'mother', 'keeper'], ['captain', 'mother', 'yrsa'], ['captain', 'mother', 'yrsa', 'ilvane', 'questDone:biscuit', 'questDone:wager'], ['captain', 'mother', 'keeper', 'ending:light'], ['captain', 'mother', 'keeper', 'ending:dark']]) {
  const p = { ...newProfile(), flags };
  for (const level of ['arena', ...Object.keys(LEVELS)]) collect(objective(p, level), texts);
  for (const t of Object.values(TALK)) collect({ name: t.name, text: t.lines(p) }, texts);
}

const files = ['src/game.ts', 'src/main.ts', 'src/sim/trade.ts', ...readdirSync('src/ui').filter((f) => f.endsWith('.ts')).map((f) => `src/ui/${f}`)];
const holes = (s: string): string[] => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();

afterEach(() => setLang('en'));

describe('Ukrainian', () => {
  it('covers every text in the game data', () => {
    expect(texts.size).toBeGreaterThan(400);
    expect([...texts].filter((t) => UK[t] === undefined)).toEqual([]);
  });

  it('covers every text the menus build from parts', () => {
    const used = files.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/\btr\('((?:[^'\\]|\\.)+)'/g)].map((m) => m[1].replace(/\\n/g, '\n')));
    expect(used.length).toBeGreaterThan(25);
    expect(used.filter((t) => UK[t] === undefined)).toEqual([]);
  });

  it('keeps the places for keys and numbers', () => {
    for (const [en, uk] of Object.entries(UK)) expect(holes(uk), en).toEqual(holes(en));
  });

  it('has no Russian letters and no look-alike Latin letters inside words', () => {
    for (const [en, uk] of Object.entries(UK)) {
      expect(uk, en).not.toMatch(/[ыэъёЫЭЪЁ]/);
      expect(uk, en).not.toMatch(/[А-яЄєІіЇїҐґ][A-Za-z]|[A-Za-z][А-яЄєІіЇїҐґ]/);
    }
  });

  it('changes texts, quotes and number forms with the language', () => {
    const points = (n: number): string => plural(n, ['point', 'points'], ['очко', 'очки', 'очок']);
    expect([tr('Saltmere'), tr('{n} gold', { n: 5 }), quote('a'), points(1), points(2)]).toEqual(['Saltmere', '5 gold', '“a”', 'point', 'points']);
    setLang('uk');
    expect(getLang()).toBe('uk');
    expect([tr('Saltmere'), tr('{n} gold', { n: 5 }), quote('a'), quote('a.'), quote('a?')]).toEqual(['Солтмер', '5 золота', '«a»', '«a».', '«a?»']);
    expect(fixed(0.2, 2)).toBe('0,20');
    expect([1, 2, 5, 11, 12, 21, 24, 111, 0].map(points)).toEqual(['очко', 'очки', 'очок', 'очок', 'очок', 'очко', 'очки', 'очок', 'очок']);
  });
});
