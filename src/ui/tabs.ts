import type { Game } from '../game';
import type { MenuKey } from '../input/input';
import type { Cost } from '../sim/trade';
import { canPay } from '../sim/trade';
import { MATERIALS } from '../data/items';
import { h } from './dom';
import { icon } from './icons';
import type { Screen } from './screens';

export interface Tab {
  id: string;
  name: string;
  /** Fills the page. Call `redraw` after anything changes. */
  draw(redraw: () => void): (HTMLElement | null)[];
  /** Shows a mark on the tab, for example unspent points. */
  mark?(): boolean;
}

/** A large panel with tabs along the top. Keeps focus on the same control when it redraws. */
export function tabbedScreen(g: Game, title: string, tabs: Tab[], first = tabs[0].id, foot?: () => (HTMLElement | null)[]): Screen {
  let current = tabs.find((t) => t.id === first) ?? tabs[0];
  const head = h('div.tabs');
  const page = h('div.page');
  const base = h('div.pagefoot');
  const draw = (): void => {
    const held = g.screens.focused()?.dataset.id;
    const scroll = [...page.querySelectorAll('.scroll')].map((e) => e.scrollTop);
    head.replaceChildren(
      h('kbd', g.input.device === 'pad' ? 'LB' : 'Q'),
      ...tabs.map((t) => h('button.tab', { class: `${t === current ? 'on' : ''} ${t.mark?.() ? 'marked' : ''}`, onclick: () => go(t) }, t.name)),
      h('kbd', g.input.device === 'pad' ? 'RB' : 'E'),
    );
    page.replaceChildren(...current.draw(draw).filter((e): e is HTMLElement => !!e));
    [...page.querySelectorAll('.scroll')].forEach((e, i) => (e.scrollTop = scroll[i] ?? 0));
    base.replaceChildren(...(foot?.() ?? []).filter((e): e is HTMLElement => !!e), h('span.grow'), h('button.btn.solid', { 'data-id': 'close', onclick: () => g.screens.close(screen) }, 'Close'));
    const same = held ? screen.el.querySelector<HTMLElement>(`[data-id="${held}"]:not([disabled])`) : null;
    if (same) g.screens.focus(same, false);
    else g.screens.focusFirst();
  };
  const go = (t: Tab): void => {
    if (t === current) return;
    current = t;
    g.audio.play('uiMove');
    g.screens.focused()?.classList.remove('focus');
    draw();
  };
  const screen: Screen = {
    el: h('div.screen.dim', h('div.panel.book', h('div.bookhead', h('h2', title), head), page, base)),
    key: (k: MenuKey) => {
      if (k !== 'tabL' && k !== 'tabR') return false;
      const i = tabs.indexOf(current);
      go(tabs[(i + (k === 'tabR' ? 1 : tabs.length - 1)) % tabs.length]);
      return true;
    },
    refresh: draw,
  };
  // The screen has to be on the stack before focus can be placed.
  queueMicrotask(draw);
  return screen;
}

export interface RowOptions {
  id: string;
  icon: string;
  color?: string;
  title: string;
  note?: string;
  right?: string | HTMLElement | null;
  on?: boolean;
  disabled?: boolean;
  first?: boolean;
  sound?: string;
  click(): void;
}

export function row(o: RowOptions): HTMLElement {
  const pic = icon(o.icon, 26);
  pic.style.color = o.color ?? '#e8dcc0';
  return h('button.btn.item', { 'data-id': o.id, 'data-sound': o.sound, 'data-first': o.first, class: o.on ? 'on' : '', disabled: o.disabled, onclick: o.click },
    h('span.pic', pic), h('span.what', h('b', o.title), o.note ? h('small', o.note) : null), o.right ? h('span.right', o.right) : null);
}

/** Price tag: what is missing is shown in red. */
export function price(g: Game, c: Cost): HTMLElement {
  const p = g.profile;
  const part = (name: string, color: string, have: number, need: number, title: string): HTMLElement => {
    const i = icon(name, 18);
    i.style.color = color;
    return h('span.cost', { class: have < need ? 'short' : '', title }, i, `${need}`);
  };
  return h('span.costs',
    Object.entries(c.mats).map(([id, n]) => part(MATERIALS[id].icon, MATERIALS[id].color, p.materials[id] ?? 0, n, MATERIALS[id].name)),
    c.gold ? part('gold', '#ffe0a0', p.gold, c.gold, 'Gold') : null);
}

/** The same price written out, for the details side. */
export function priceList(g: Game, c: Cost): HTMLElement {
  const p = g.profile;
  const line = (name: string, color: string, label: string, have: number, need: number): HTMLElement => {
    const i = icon(name, 20);
    i.style.color = color;
    return h('div.need', { class: have < need ? 'short' : '' }, i, h('span', label), h('b', `${have} / ${need}`));
  };
  return h('div.needs',
    Object.entries(c.mats).map(([id, n]) => line(MATERIALS[id].icon, MATERIALS[id].color, MATERIALS[id].name, p.materials[id] ?? 0, n)),
    c.gold ? line('gold', '#ffe0a0', 'Gold', p.gold, c.gold) : null);
}

export const affordable = (g: Game, c: Cost): boolean => canPay(g.profile, c);

/** One line of a comparison: green when the change helps, red when it hurts. */
export function stat(label: string, value: string, now?: number, next?: number, moreIsBetter = true): HTMLElement {
  const diff = now === undefined || next === undefined ? 0 : next - now;
  const cls = Math.abs(diff) < 1e-6 ? '' : diff > 0 === moreIsBetter ? 'good' : 'bad';
  const arrow = cls ? (diff > 0 ? ' ▲' : ' ▼') : '';
  return h('div.stat', h('span', label), h('b', { class: cls }, value + arrow));
}

export function purse(g: Game): HTMLElement {
  return h('span.pursetag', icon('gold', 22), `${g.profile.gold}`);
}
