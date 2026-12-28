import { DEFAULT_BINDINGS, DEFAULT_PAD, keyName, padName, type Action } from '../input/input';
import { DIFFICULTY, type DifficultyName, type QualityName, type Settings } from '../save';
import type { Game } from '../game';
import { tr, type Lang } from '../i18n';
import { h } from './dom';
import type { Screen } from './screens';
import { tabbedScreen, type Tab } from './tabs';

export const ACTIONS: [Action, string][] = [
  ['up', 'Walk up'], ['down', 'Walk down'], ['left', 'Walk left'], ['right', 'Walk right'], ['light', 'Light attack'], ['heavy', 'Heavy attack'],
  ['block', 'Block and parry'], ['dodge', 'Dodge'], ['skill1', 'Skill 1'], ['skill2', 'Skill 2'], ['skill3', 'Skill 3'], ['interact', 'Interact'],
  ['potion', 'Drink flask'], ['tonic', 'Drink tonic'], ['swap', 'Switch weapon'], ['lock', 'Lock on'], ['inventory', 'Pack'], ['skills', 'Skills'], ['map', 'Map'],
];
/** What a gamepad button can be given to. Walking stays on the stick. */
export const PAD_ACTIONS: [Action, string][] = [...ACTIONS.filter(([a]) => !['up', 'down', 'left', 'right', 'skills'].includes(a)), ['pause', 'Pause']];

type Range = 'master' | 'sfx' | 'music' | 'shake' | 'rumble' | 'brightness';
type Switch = 'numbers' | 'bars' | 'fps' | 'flashes' | 'pauseAway' | 'muteAway' | 'minimap';

export function settingsScreen(g: Game): Screen {
  const s: Settings = g.settings;
  const save = (): void => g.applySettings();
  const slider = (label: string, note: string, key: Range): HTMLElement => {
    const out = h('span', { style: 'margin-left:.8em;font-variant-numeric:tabular-nums' });
    const input = h('input.btn', { type: 'range', min: 0, max: 100, step: 5, 'aria-label': label, 'data-id': key });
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
      if (key === 'rumble') g.input.shake(0.8, 0.8, 180);
    };
    return h('div.row', h('div.label', label, note ? h('small', note) : null), h('div', { style: 'display:flex;align-items:center' }, input, out));
  };
  const choice = <T extends string>(label: string, note: string, options: [T, string][], get: () => T, set: (v: T) => void): HTMLElement => {
    const seg = h('div.seg');
    const draw = (): void => {
      seg.querySelectorAll('.btn').forEach((b, i) => b.classList.toggle('on', options[i][0] === get()));
    };
    seg.append(...options.map(([v, name]) => h('button.btn', { 'data-id': `${label}:${v}`, onclick: () => { set(v); draw(); save(); } }, name)));
    draw();
    return h('div.row', h('div.label', label, note ? h('small', note) : null), seg);
  };
  const pick = <K extends 'text' | 'camera' | 'limit' | 'colours' | 'aim'>(label: string, note: string, key: K, options: [Settings[K], string][]): HTMLElement =>
    choice<Settings[K]>(label, note, options, () => s[key], (v) => (s[key] = v));
  const toggle = (label: string, note: string, key: Switch): HTMLElement =>
    choice(label, note, [['on', 'On'], ['off', 'Off']], () => (s[key] ? 'on' : 'off'), (v) => (s[key] = v === 'on'));

  const keyButton = (a: Action, redraw: () => void): HTMLElement => {
    const b = h('button.btn.solid', { 'data-id': `key:${a}` }, g.input.bindings[a].map((c) => tr(keyName(c))).join(' / '));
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
          redraw();
        };
      }, 0);
    };
    return b;
  };
  const padButton = (a: Action, redraw: () => void): HTMLElement => {
    const b = h('button.btn.solid', { 'data-id': `pad:${a}` }, padName(s.pad[a]) || '–');
    b.onclick = () => {
      b.textContent = tr('Press a button');
      setTimeout(() => {
        g.input.capturePad = (button) => {
          // Two actions never share a button: the other one takes over what this one had.
          const mine = s.pad[a];
          for (const [other] of PAD_ACTIONS) if (other !== a && s.pad[other] === button) s.pad[other] = mine;
          s.pad[a] = button;
          save();
          redraw();
        };
      }, 0);
    };
    return b;
  };

  const page = (...rows: HTMLElement[]): HTMLElement[] => [h('div.rows.scroll.settings', rows)];
  const tabs: Tab[] = [
    {
      id: 'game', name: 'Game', draw: () => page(
        choice<Lang>('Language', '', [['en', 'English'], ['uk', 'Українська']], () => s.lang, (v) => (s.lang = v)),
        choice<DifficultyName>('Difficulty', 'Takes effect in the next area.', (Object.keys(DIFFICULTY) as DifficultyName[]).map((k) => [k, DIFFICULTY[k].name]), () => s.difficulty, (v) => (s.difficulty = v)),
        choice('Block', 'Press once to raise the guard and once more to lower it.', [['hold', 'Hold'], ['press', 'Press']], () => (s.blockToggle ? 'press' : 'hold'), (v) => (s.blockToggle = v === 'press')),
        pick('Text size', '', 'text', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']]),
        toggle('Small map', '', 'minimap'), toggle('Damage numbers', '', 'numbers'), toggle('Enemy health bars', '', 'bars'),
        toggle('Pause when you leave the window', '', 'pauseAway'),
      ),
    },
    {
      id: 'picture', name: 'Picture', draw: () => page(
        choice<QualityName>('Picture quality', 'Lower it if the game stutters.', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High'], ['ultra', 'Ultra']], () => s.quality, (v) => (s.quality = v)),
        slider('Brightness', '', 'brightness'),
        pick('Camera', '', 'camera', [['near', 'Near'], ['normal', 'Normal'], ['far', 'Far']]),
        pick('Warning colours', 'The marks under enemy attacks. Yellow stands for orange, blue for red.', 'colours', [['warm', 'Orange and red'], ['clear', 'Yellow and blue']]),
        slider('Screen shake', '', 'shake'), toggle('Bright flashes', '', 'flashes'),
        pick('Frame limit', 'A lower limit keeps a laptop cooler.', 'limit', [['none', 'None'], ['60', '60'], ['30', '30']]),
        toggle('Frame rate', '', 'fps'),
      ),
    },
    {
      id: 'sound', name: 'Sound', draw: () => page(
        slider('Master volume', '', 'master'), slider('Effects', '', 'sfx'), slider('Music', '', 'music'),
        toggle('Silence when you leave the window', '', 'muteAway'),
      ),
    },
    {
      id: 'keys', name: 'Keys', draw: (redraw) => page(
        h('div.cols.keys', ACTIONS.map(([a, name]) => h('div.row', h('span', name), keyButton(a, redraw)))),
        h('div.foot-row', h('button.btn.solid', { 'data-id': 'resetKeys', onclick: () => { s.bindings = structuredClone(DEFAULT_BINDINGS); save(); redraw(); } }, 'Reset keys')),
      ),
    },
    {
      id: 'pad', name: 'Gamepad', draw: (redraw) => page(
        slider('Vibration', '', 'rumble'),
        pick('Aim help', 'Turns blows toward the nearest enemy.', 'aim', [['off', 'Off'], ['light', 'Light'], ['strong', 'Strong']]),
        h('div.cols.keys', PAD_ACTIONS.map(([a, name]) => h('div.row', h('span', name), padButton(a, redraw)))),
        h('div.foot-row', h('button.btn.solid', { 'data-id': 'resetPad', onclick: () => { s.pad = { ...DEFAULT_PAD }; save(); redraw(); } }, 'Reset buttons')),
      ),
    },
  ];
  const screen = tabbedScreen(g, 'Settings', tabs, 'game', () => [h('button.btn.solid', { 'data-id': 'full', onclick: () => void g.toggleFullscreen() }, 'Full screen')]);
  screen.closed = () => { g.input.capture = g.input.capturePad = null; };
  return screen;
}
