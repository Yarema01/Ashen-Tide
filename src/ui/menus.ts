import { keyName, padName, type MenuKey } from '../input/input';
import { LEVELS } from '../data/levels';
import { ENDINGS } from '../data/story';
import { desktop } from '../desktop';
import type { Game } from '../game';
import { isFinished } from '../sim/profile';
import { plural, tr } from '../i18n';
import { h } from './dom';
import type { Screen } from './screens';
import { ACTIONS, PAD_ACTIONS, settingsScreen } from './settings';

type Btn = [label: string, run: () => void, opt?: { disabled?: boolean; first?: boolean; cls?: string }];

const buttons = (list: Btn[]): HTMLElement[] =>
  list.map(([label, run, o]) => h('button.btn', { onclick: run, disabled: o?.disabled, 'data-first': o?.first, class: o?.cls ?? '' }, label));

export function titleScreen(g: Game): Screen {
  const save = g.saves.load();
  const list: Btn[] = [];
  if (save) list.push(['Continue', () => g.continueGame(), { first: true }]);
  list.push(['New voyage', () => (g.saves.free() >= 0 ? g.newGame() : g.screens.push(voyagesScreen(g, true)))]);
  if (save) list.push(['Voyages', () => g.screens.push(voyagesScreen(g, false))]);
  list.push(['Settings', () => g.screens.push(settingsScreen(g))], ['How to play', () => g.screens.push(helpScreen(g))]);
  if (desktop) list.push(['Quit game', () => desktop?.quit()]);
  const place = save ? tr('Level {n}, {time} played.', { n: save.level, time: formatTime(save.stats.time) }) : 'Headphones suit it. So does a gamepad.';
  return {
    escape: false,
    el: h('div.screen.title', h('div.box', h('h1', 'Ashen Tide'), h('p.tag', 'The great lamp is out. Go and light it.'), h('div.list', buttons(list)), h('p.foot', place))),
  };
}

/** The three saved voyages. When `replace` is on, picking one starts a new voyage in its place. */
function voyagesScreen(g: Game, replace: boolean): Screen {
  const box = h('div.voyages');
  const draw = (): void => {
    box.replaceChildren(...g.saves.list().map((p, i) => {
      const name = tr('Voyage {n}', { n: i + 1 });
      if (!p) return h('div.voyage', h('button.btn.solid', { onclick: () => { g.screens.clear(); g.newGame(i); } }, h('b', name), h('small', 'Empty. Start here.')));
      const place = LEVELS[p.home.level]?.name ?? 'The Sparring Ground';
      const again = p.cycle ? ` · ${tr('Tide {n}', { n: p.cycle + 1 })}` : '';
      const about = `${tr(place)} · ${tr('Level {n}, {time} played.', { n: p.level, time: formatTime(p.stats.time) })}${again}`;
      const open = replace
        ? () => g.screens.push(confirmScreen(g, 'Start over?', 'This voyage will be replaced as soon as the new one begins.', 'Start a new voyage', () => g.newGame(i)))
        : () => g.continueGame(i);
      return h('div.voyage', h('button.btn.solid', { 'data-first': i === g.saves.slot, onclick: open }, h('b', name), h('small', about)),
        replace ? null : h('button.btn', { onclick: () => g.screens.push(confirmScreen(g, 'Delete this voyage?', 'It cannot be brought back.', 'Delete', () => {
          g.saves.erase(i);
          if (g.saves.slot === i) g.saves.use(Math.max(0, g.saves.list().findIndex((q) => q)));
          g.screens.replace([titleScreen(g)]);
        })) }, 'Delete'));
    }));
  };
  draw();
  return {
    el: h('div.screen.dim', h('div.panel.pausebox.wider', h('h2', replace ? 'Which voyage to replace?' : 'Voyages'), box,
      h('div.list', ...buttons([['Back', () => g.screens.pop()]])))),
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

/** Asks before a finished voyage starts over as New Game+. */
const sailAgainScreen = (g: Game, run: () => void): Screen =>
  confirmScreen(g, 'Sail again?', 'The story starts over on the first beach. You keep your level, skills, weapons, armour, gold and everything in your pack. Enemies are much stronger, and the main bosses have learned something new. Side quests, chests and lamps start over too.', 'Sail again', run);

export function pauseScreen(g: Game): Screen {
  return {
    el: h('div.screen.dim', h('div.panel.pausebox', h('h2', 'Paused'), h('div.list', ...buttons([
      ['Resume', () => g.screens.pop(), { first: true }],
      ['Pack', () => g.openPack('gear')],
      ['Skills', () => g.openPack('skills')],
      ['Map', () => g.openPack('map')],
      ...(isFinished(g.profile) ? [['Sail again', () => g.screens.push(sailAgainScreen(g, () => g.sailAgain()))] as Btn] : []),
      ['Settings', () => g.screens.push(settingsScreen(g))],
      ['How to play', () => g.screens.push(helpScreen(g))],
      ['Save and quit to title', () => g.quitToTitle()],
    ])))),
  };
}

export function helpScreen(g: Game): Screen {
  const row = (a: string, b: string): HTMLElement => h('div.row', h('span', b), h('kbd', a));
  return {
    el: h('div.screen.dim', h('div.panel.wide', h('h2', 'How to play'),
      h('div.cols', { style: 'margin:.8em 0;overflow:auto' },
        h('div.keys', h('h3', { style: 'color:var(--brass);margin-bottom:.4em' }, 'Keyboard and mouse'), ACTIONS.map(([a, n]) => row(g.input.bindings[a].map((c) => tr(keyName(c))).join(' / '), n))),
        h('div.keys', h('h3', { style: 'color:var(--brass);margin-bottom:.4em' }, 'Gamepad'), row('Left stick', 'Walk'), row('Right stick', 'Aim, or pick a target while locked on'), PAD_ACTIONS.map(([a, n]) => row(padName(g.input.padBindings[a]) || '–', n)),
          h('p', { style: 'line-height:1.6;color:var(--mute);margin-top:1em' }, 'Orange marks can be blocked or parried. Red marks cannot: dodge or walk out. Raise your guard just before a hit to parry, then strike for a counter. Dodge at the last moment to slow time.'))),
      h('div.foot-row', h('button.btn.solid', { onclick: () => g.screens.pop() }, 'Back')))),
  };
}

/** The last page: which ending it was, how the voyage went, and where to go from here. */
export function creditsScreen(g: Game, kind: 'light' | 'dark', walk: () => void, title: () => void, again: () => void): Screen {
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
      h('div.list', ...buttons([['Walk the isles', walk, { first: true }], ['Sail again', () => g.screens.push(sailAgainScreen(g, again))], ['Return to title', title]])),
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
