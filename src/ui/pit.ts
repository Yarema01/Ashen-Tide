import { ENEMIES } from '../data/enemies';
import { TALK } from '../data/story';
import type { TrialMode } from '../data/trials';
import type { Game } from '../game';
import { quote, tr } from '../i18n';
import { recordKey, rushBosses } from '../sim/trial';
import { h } from './dom';
import type { Screen } from './screens';

/** Minutes and seconds, as on a stopwatch. */
export const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Brannagh offers the two fights of the pit. */
export function pitScreen(g: Game): Screen {
  const p = g.profile;
  const bosses = rushBosses(p);
  const go = (mode: TrialMode) => (): void => {
    g.screens.close(s);
    void g.travel('pit', 'start', { trial: mode });
  };
  const rush = p.records[recordKey('rush', bosses.length)];
  const waves = p.records[recordKey('survival', 0)];
  const s: Screen = {
    el: h('div.screen.dim', h('div.panel.pausebox.wider', h('h2', 'Brannagh’s Pit'), h('p.says', quote(tr(TALK.brannagh.lines(p)))),
      h('h3', 'Boss rush'),
      h('p', 'Everyone you have put to rest, one after another, against the clock.'),
      h('p.hint', bosses.map((id) => tr(ENEMIES[id].name)).join(', ')),
      h('p.hint', rush ? tr('Best time: {time}', { time: clock(rush) }) : 'No time set yet.'),
      h('div.list', h('button.btn.solid', { 'data-id': 'rush', 'data-first': true, disabled: !bosses.length, onclick: go('rush') }, 'Face them all')),
      h('h3', { style: 'margin-top:1.2em' }, 'No last bell'),
      h('p', 'Wave after wave, each stronger than the one before. It ends when you fall or walk out.'),
      h('p.hint', waves ? tr('Best: {n} waves', { n: waves }) : 'No waves held yet.'),
      h('div.list', h('button.btn.solid', { 'data-id': 'survival', onclick: go('survival') }, 'Hold the sand')),
      h('p.hint', 'Your flask is filled at the gate, and nobody loses gold in the pit.'),
      h('div.list', h('button.btn', { onclick: () => g.screens.close(s) }, 'Close')))),
  };
  return s;
}
