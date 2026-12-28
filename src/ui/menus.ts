import { DEFAULT_BINDINGS, keyName, type Action, type MenuKey } from '../input/input';
import { DIFFICULTY, type DifficultyName, type QualityName, type Settings } from '../save';
import { ENDINGS } from '../data/story';
import { desktop } from '../desktop';
import type { Game } from '../game';
import { plural, tr, type Lang } from '../i18n';
import { h } from './dom';
import type { Screen } from './screens';

type Btn = [label: string, run: () => void, opt?: { disabled?: boolean; first?: boolean; cls?: string }];

const buttons = (list: Btn[]): HTMLElement[] =>
  list.map(([label, run, o]) => h('button.btn', { onclick: run, disabled: o?.disabled, 'data-first': o?.first, class: o?.cls ?? '' }, label));

export function titleScreen(g: Game): Screen {
  const save = g.saves.load();
  const list: Btn[] = [];
  if (save) list.push(['Continue', () => g.continueGame(), { first: true }]);
  list.push(['New voyage', () => (save ? g.screens.push(confirmScreen(g, 'Start over?', 'Your saved voyage will be replaced as soon as the new one begins.', 'Start a new voyage', () => g.newGame())) : g.newGame())]);
  list.push(['Settings', () => g.screens.push(settingsScreen(g))], ['How to play', () => g.screens.push(helpScreen(g))]);
  if (desktop) list.push(['Quit game', () => desktop?.quit()]);
  const place = save ? tr('Level {n}, {time} played.', { n: save.level, time: formatTime(save.stats.time) }) : 'Headphones suit it. So does a gamepad.';
  return {
    escape: false,
    el: h('div.screen.title', h('div.box', h('h1', 'Ashen Tide'), h('p.tag', 'The great lamp is out. Go and light it.'), h('div.list', buttons(list)), h('p.foot', place))),
  };
}

export function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  return m < 60 ? tr('{m} min', { m }) : tr('{h} h {m} min', { h: Math.floor(m / 60), m: m % 60 });
}

export function confirmScreen(g: Game, title: string, text: string, yes: string, run: () => void): Screen {
  const s: Screen = {
    el: h('div.screen.dim', h('div.panel.pausebox', h('h2', title), h('p', { style: 'text-align:center;line-height:1.5;margin:0 0 1.2em' }, text), h('div.list', ...buttons([
      [yes, () => { g.screens.close(s); run(); }],
      ['Go back', () => g.screens.close(s), { first: true }],
    ])))),
  };
  return s;
}

export function pauseScreen(g: Game): Screen {
  return {
    el: h('div.screen.dim', h('div.panel.pausebox', h('h2', 'Paused'), h('div.list', ...buttons([
      ['Resume', () => g.screens.pop(), { first: true }],
      ['Pack', () => g.openPack('gear')],
      ['Skills', () => g.openPack('skills')],
      ['Map', () => g.openPack('map')],
      ['Settings', () => g.screens.push(settingsScreen(g))],
      ['How to play', () => g.screens.push(helpScreen(g))],
      ['Save and quit to title', () => g.quitToTitle()],
    ])))),
  };
}

const ACTIONS: [Action, string][] = [
  ['up', 'Walk up'], ['down', 'Walk down'], ['left', 'Walk left'], ['right', 'Walk right'], ['light', 'Light attack'], ['heavy', 'Heavy attack'],
  ['block', 'Block and parry'], ['dodge', 'Dodge'], ['skill1', 'Skill 1'], ['skill2', 'Skill 2'], ['skill3', 'Skill 3'], ['interact', 'Interact'],
  ['potion', 'Drink flask'], ['tonic', 'Drink tonic'], ['swap', 'Switch weapon'], ['inventory', 'Pack'], ['skills', 'Skills'], ['map', 'Map'],
];
const PAD_HELP: [string, string][] = [
  ['Left stick', 'Walk'], ['Right stick', 'Aim'], ['X', 'Light attack'], ['Y', 'Heavy attack'], ['A', 'Dodge'], ['B', 'Interact'], ['LB', 'Block and parry'],
  ['RB, RT, LT', 'Skills 1, 2, 3'], ['D-pad up', 'Drink flask'], ['D-pad down', 'Drink tonic'], ['D-pad right', 'Switch weapon'], ['D-pad left', 'Map'], ['View', 'Pack'], ['Menu', 'Pause'],
];

export function helpScreen(g: Game): Screen {
  const row = (a: string, b: string): HTMLElement => h('div.row', h('span', b), h('kbd', a));
  return {
    el: h('div.screen.dim', h('div.panel.wide', h('h2', 'How to play'),
      h('div.cols', { style: 'margin:.8em 0;overflow:auto' },
        h('div.keys', h('h3', { style: 'color:var(--brass);margin-bottom:.4em' }, 'Keyboard and mouse'), ACTIONS.map(([a, n]) => row(g.input.bindings[a].map((c) => tr(keyName(c))).join(' / '), n))),
        h('div.keys', h('h3', { style: 'color:var(--brass);margin-bottom:.4em' }, 'Gamepad'), PAD_HELP.map(([a, n]) => row(a, n)),
          h('p', { style: 'line-height:1.6;color:var(--mute);margin-top:1em' }, 'Orange marks can be blocked or parried. Red marks cannot: dodge or walk out. Raise your guard just before a hit to parry, then strike for a counter. Dodge at the last moment to slow time.'))),
      h('div.foot-row', h('button.btn.solid', { onclick: () => g.screens.pop() }, 'Back')))),
  };
}

export function settingsScreen(g: Game): Screen {
  const s = g.settings;
  const rows = h('div.rows');
  const keys = h('div.cols.keys');
  const s0: Screen = { el: h('div') };
  const save = (): void => g.applySettings();
  const slider = (label: string, key: 'master' | 'sfx' | 'music' | 'shake'): HTMLElement => {
    const out = h('span', { style: 'margin-left:.8em;font-variant-numeric:tabular-nums' });
    const input = h('input.btn', { type: 'range', min: 0, max: 100, step: 5, 'aria-label': label });
    const show = (): void => {
      input.style.setProperty('--v', `${input.value}%`);
      out.textContent = `${input.value}%`;
    };
    input.value = String(Math.round(s[key] * 100));
    show();
    input.oninput = () => {
      s[key] = Number(input.value) / 100;
      show();
      save();
      if (key === 'sfx' || key === 'master') g.audio.play('uiMove');
    };
    return h('div.row', h('label', label), h('div', { style: 'display:flex;align-items:center' }, input, out));
  };
  const choice = <T extends string>(label: string, note: string, options: [T, string][], get: () => T, set: (v: T) => void): HTMLElement => {
    const seg = h('div.seg');
    const draw = (): void => {
      seg.querySelectorAll('.btn').forEach((b, i) => b.classList.toggle('on', options[i][0] === get()));
    };
    seg.append(...options.map(([v, name]) => h('button.btn', { onclick: () => { set(v); draw(); save(); } }, name)));
    draw();
    return h('div.row', h('div.label', label, note ? h('small', note) : null), seg);
  };
  const toggle = (label: string, note: string, key: 'numbers' | 'bars' | 'fps'): HTMLElement =>
    choice(label, note, [['on', 'On'], ['off', 'Off']], () => (s[key] ? 'on' : 'off'), (v) => (s[key] = v === 'on'));
  const drawKeys = (): void => {
    keys.replaceChildren(...ACTIONS.map(([a, name]) => {
      const b = h('button.btn.solid', g.input.bindings[a].map((c) => tr(keyName(c))).join(' / '));
      b.onclick = () => {
        b.textContent = tr('Press a key');
        setTimeout(() => {
          g.input.capture = (code) => {
            if (code !== 'Escape') {
              for (const [other] of ACTIONS) if (other !== a) s.bindings[other] = s.bindings[other].filter((c) => c !== code);
              for (const [other] of ACTIONS) if (!s.bindings[other].length) s.bindings[other] = s.bindings[a].slice(0, 1);
              s.bindings[a] = [code];
              save();
            }
            drawKeys();
            g.screens.focusFirst();
          };
        }, 0);
      };
      return h('div.row', h('span', name), b);
    }));
  };
  drawKeys();
  rows.append(
    choice<Lang>('Language', '', [['en', 'English'], ['uk', 'Українська']], () => s.lang, (v) => (s.lang = v)),
    slider('Master volume', 'master'), slider('Effects', 'sfx'), slider('Music', 'music'), slider('Screen shake', 'shake'),
    choice<DifficultyName>('Difficulty', 'Takes effect in the next area.', (Object.keys(DIFFICULTY) as DifficultyName[]).map((k) => [k, DIFFICULTY[k].name]), () => s.difficulty, (v) => (s.difficulty = v)),
    choice<QualityName>('Picture quality', 'Lower it if the game stutters.', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']], () => s.quality, (v) => (s.quality = v)),
    toggle('Damage numbers', '', 'numbers'), toggle('Enemy health bars', '', 'bars'), toggle('Frame rate', '', 'fps'),
    h('h3', { style: 'color:var(--brass);margin:.8em 0 .2em;font-size:1.25em' }, 'Keys'), keys,
  );
  s0.el = h('div.screen.dim', h('div.panel.wide', h('h2', { style: 'margin-bottom:.6em' }, 'Settings'), rows, h('div.foot-row',
    h('button.btn.solid', { onclick: () => { s.bindings = structuredClone(DEFAULT_BINDINGS); save(); drawKeys(); } }, 'Reset keys'),
    h('button.btn.solid', { onclick: () => void g.toggleFullscreen() }, 'Full screen'),
    h('button.btn.solid', { onclick: () => g.screens.pop() }, 'Done'))));
  s0.closed = () => { g.input.capture = null; };
  return s0;
}

/** The last page: which ending it was, how the voyage went, and where to go from here. */
export function creditsScreen(g: Game, kind: 'light' | 'dark', walk: () => void, title: () => void): Screen {
  const e = ENDINGS[kind];
  const st = g.profile.stats;
  const count = (n: number, en: [string, string], uk: [string, string, string]): string => `${n} ${plural(n, en, uk)}`;
  return {
    escape: false,
    el: h('div.screen.ending', { class: kind }, h('div.box',
      h('p.kicker', 'Ashen Tide'), h('h1', e.title), h('p.tag', e.line),
      h('p.tally', tr('Level {n}. {time} at sea and on foot. {foes} laid to rest, {blows} parried, {deaths}.', {
        n: g.profile.level, time: formatTime(st.time),
        foes: count(st.kills, ['foe', 'foes'], ['ворог', 'вороги', 'ворогів']), blows: count(st.parries, ['blow', 'blows'], ['удар', 'удари', 'ударів']),
        deaths: count(st.deaths, ['death', 'deaths'], ['смерть', 'смерті', 'смертей']),
      })),
      h('div.list', ...buttons([['Walk the isles', walk, { first: true }], ['Return to title', title]])),
      h('p.foot', 'There is another answer. The lens will be waiting at the top of the stair.'))),
  };
}

export function noteScreen(g: Game, title: string, text: string): Screen {
  const s: Screen = {
    el: h('div.screen.dim', h('div.panel.note-paper', h('h2', title), h('p', text), h('button.btn', { onclick: () => g.screens.close(s) }, 'Close'))),
    key: (k: MenuKey) => {
      if (k !== 'ok' && k !== 'back') return true;
      g.screens.close(s);
      return true;
    },
  };
  return s;
}

export type { Settings };
