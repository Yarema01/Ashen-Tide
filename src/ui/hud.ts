import { ITEMS, MATERIALS, RUNES, ARMORS } from '../data/items';
import { SKILLS } from '../data/skills';
import type { Loot } from '../data/types';
import { WEAPONS } from '../data/weapons';
import type { Input } from '../input/input';
import type { World } from '../sim/world';
import { rank, xpForLevel } from '../sim/profile';
import { getLang, num, tr } from '../i18n';
import { h, setStyle, setText } from './dom';
import { icon } from './icons';

interface Slot {
  el: HTMLElement;
  pic: HTMLElement;
  cd: HTMLElement;
  sec: HTMLElement;
  count: HTMLElement;
  key: HTMLElement;
  shown: string;
  wasReady: boolean;
}

export function lootLabel(l: Loot): { text: string; icon: string; color: string } {
  switch (l.t) {
    case 'gold':
      return { text: tr('{n} gold', { n: l.n }), icon: 'gold', color: '#ffe0a0' };
    case 'mat':
      return { text: `${tr(MATERIALS[l.id].name)}${l.n > 1 ? ` x${l.n}` : ''}`, icon: MATERIALS[l.id].icon, color: MATERIALS[l.id].color };
    case 'item':
      return { text: `${tr(ITEMS[l.id].name)}${l.n > 1 ? ` x${l.n}` : ''}`, icon: 'vial', color: ITEMS[l.id].color };
    case 'rune':
      return { text: RUNES[l.id].name, icon: RUNES[l.id].element, color: runeColor(RUNES[l.id].element) };
    case 'weapon':
      return { text: WEAPONS[l.id].name, icon: WEAPONS[l.id].kind, color: '#ffe0a0' };
    case 'armor':
      return { text: ARMORS[l.id].name, icon: 'armor', color: '#ffe0a0' };
    case 'key':
      return { text: l.name, icon: 'key', color: '#ffd46a' };
    case 'flask':
      return { text: 'Flask holds one more drink', icon: 'flask', color: '#ff9a80' };
  }
}

export const runeColor = (e: string): string => ({ fire: '#ff8a4a', frost: '#9adfff', poison: '#b4e45a', lightning: '#cdb0ff' })[e] ?? '#ffffff';

/** In-game overlay. Writes to the DOM only when a value changes. */
export class Hud {
  private lines: { id: string; n: number; el: HTMLElement }[] = [];
  private ages = 0;
  readonly root: HTMLElement;
  private readonly hp = h('i.fill');
  private readonly hpGhost = h('i.ghost');
  private readonly shell = h('i.shell');
  private readonly hpText = h('span');
  private readonly st = h('i.fill');
  private readonly stBar = h('div.bar.stamina', this.st);
  private readonly level = h('b');
  private readonly medal: HTMLElement;
  private readonly xp: SVGCircleElement;
  private readonly effects = h('div.effects');
  private readonly slots: Slot[] = [];
  private readonly flask: Slot;
  private readonly tonic: Slot;
  private readonly gold = h('span');
  private readonly weapon = h('div.weapon');
  private readonly other = h('div.other');
  private readonly quest = h('div.quest');
  readonly map = h('canvas', { width: 220, height: 220 });
  private readonly boss = h('div.boss');
  private readonly bossName = h('h2');
  private readonly bossHp = h('i.fill');
  private readonly bossGhost = h('i.ghost');
  private readonly bossPoise = h('i.fill');
  private readonly bossMarks = h('div');
  private readonly prompt = h('div.prompt.off');
  private readonly promptKey = h('kbd');
  private readonly promptText = h('span');
  private readonly feed = h('div.feed');
  private readonly toastEl = h('div.toast');
  private readonly lesson = h('div.lesson');
  private readonly cardEl = h('div.card');
  readonly fps = h('div.fps');
  private ghost = 1;
  private bGhost = 1;
  private bossId = -1;
  private toastT = 0;
  private lessonT = 0;
  private cardT = 0;
  private weaponKey = '';
  private effectKey = '';
  private lowFlash = 0;

  constructor(private readonly input: Input) {
    const ring = h('div', { html: '<svg class="xp" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" pathLength="100" stroke-dasharray="0 100"/></svg>' });
    this.xp = ring.querySelector('circle')!;
    this.medal = h('div.medal', ring.firstElementChild as Element, this.level);
    const belt = h('div.belt');
    for (let i = 0; i < 3; i++) {
      const s = this.slot('');
      this.slots.push(s);
      belt.append(s.el);
    }
    this.flask = this.slot('flask');
    this.flask.el.classList.add('gap');
    this.flask.pic.append(icon('flask'));
    this.tonic = this.slot('');
    belt.append(this.flask.el, this.tonic.el);
    this.prompt.append(this.promptKey, this.promptText);
    this.boss.append(this.bossName, h('div.bar', this.bossGhost, this.bossHp, this.bossMarks), h('div.bar.poise', this.bossPoise));
    this.root = h(
      'div.hud',
      h('div.vitals', this.effects, this.medal, h('div.bars', h('div.bar', this.hpGhost, this.hp, this.shell, this.hpText), this.stBar)),
      belt,
      h('div.purse', this.weapon, this.other, h('div.gold', icon('gold', 22), this.gold)),
      this.quest,
      h('div.mapbox', this.map),
      this.boss,
      this.prompt,
      this.feed,
      this.toastEl,
      this.lesson,
      this.cardEl,
      this.fps,
    );
  }

  private slot(cls: string): Slot {
    const pic = h('div');
    const cd = h('div.cd');
    const sec = h('div.sec');
    const count = h('div.count');
    const key = h('kbd.key');
    return { el: h('div.slot', { class: cls }, pic, cd, sec, count, key), pic, cd, sec, count, key, shown: '?', wasReady: true };
  }

  show(on: boolean): void {
    this.root.classList.toggle('off', !on);
  }

  update(w: World, dt: number, project: (x: number, y: number, z: number) => { x: number; y: number }): void {
    const p = w.player;
    const s = w.stats;
    const f = w.profile;
    const hp = p.hp / s.maxHp;
    this.ghost = hp < this.ghost ? Math.max(hp, this.ghost - dt * 0.45) : hp;
    setStyle(this.hp, 'transform', `scaleX(${hp.toFixed(3)})`);
    setStyle(this.hpGhost, 'transform', `scaleX(${this.ghost.toFixed(3)})`);
    setStyle(this.shell, 'transform', `scaleX(${p.shell ? (p.shell.hp / p.shell.max).toFixed(3) : 0})`);
    setText(this.hpText, `${Math.ceil(p.hp)} / ${s.maxHp}`);
    setStyle(this.st, 'transform', `scaleX(${(p.stamina / s.maxStamina).toFixed(3)})`);
    this.lowFlash -= dt;
    this.stBar.classList.toggle('low', this.lowFlash > 0);
    setText(this.level, String(f.level));
    this.medal.classList.toggle('points', f.points > 0);
    const xp = Math.round((f.xp / xpForLevel(f.level)) * 100);
    if (this.xp.getAttribute('data-v') !== String(xp)) {
      this.xp.setAttribute('data-v', String(xp));
      this.xp.setAttribute('stroke-dasharray', `${xp} 100`);
    }
    this.updateEffects(w);

    this.slots.forEach((slot, i) => {
      const id = f.slots[i];
      const ok = !!id && rank(f, id) > 0;
      const key = ok ? id : '';
      if (slot.shown !== key) {
        slot.shown = key;
        slot.pic.replaceChildren(icon(key || 'empty'));
        slot.el.classList.toggle('vacant', !key);
      }
      setText(slot.key, this.input.label(`skill${i + 1}` as 'skill1'));
      const total = ok ? SKILLS[id].active!.cooldown : 1;
      const left = ok ? (p.cooldowns[id] ?? 0) : 0;
      this.cooldown(slot, left, total, ok);
    });
    setText(this.flask.count, String(f.flask.charges));
    this.flask.el.classList.toggle('vacant', f.flask.charges === 0);
    setText(this.flask.key, this.input.label('potion'));
    setStyle(this.flask.cd, '--k', '0%');
    const tonic = f.tonic && f.items[f.tonic] ? f.tonic : '';
    if (this.tonic.shown !== tonic) {
      this.tonic.shown = tonic;
      this.tonic.pic.replaceChildren(icon(tonic ? 'vial' : 'empty'));
      this.tonic.el.classList.toggle('vacant', !tonic);
      this.tonic.pic.style.color = tonic ? ITEMS[tonic].color : '';
    }
    setText(this.tonic.count, tonic ? String(f.items[tonic]) : '');
    setText(this.tonic.key, this.input.label('tonic'));

    setText(this.gold, num(f.gold));
    const second = f.equipped[1] !== null ? f.weapons[f.equipped[f.hand === 0 ? 1 : 0] ?? 0] : null;
    const wk = `${s.weapon.id}|${s.item.level}|${s.item.runes.join()}|${second?.id}|${second?.level}|${this.input.device}|${getLang()}`;
    if (wk !== this.weaponKey) {
      this.weaponKey = wk;
      const runes = s.runes.map((r) => {
        const el = icon(r.element, 18);
        el.style.color = runeColor(r.element);
        return el;
      });
      this.weapon.replaceChildren(...runes, `${tr(s.weapon.name)}${s.item.level ? ` +${s.item.level}` : ''}`, icon(s.weapon.kind, 26));
      this.other.replaceChildren(...(second ? [h('kbd', this.input.label('swap')), ` ${tr(WEAPONS[second.id].name)}${second.level ? ` +${second.level}` : ''}`] : []));
    }

    this.updateBoss(w, dt);
    const pr = w.prompt;
    this.prompt.classList.toggle('off', !pr);
    if (pr) {
      setText(this.promptKey, this.input.label('interact'));
      setText(this.promptText, pr.text);
      const at = project(pr.x, 2.1, pr.z);
      setStyle(this.prompt, 'transform', `translate(calc(${(at.x * 100).toFixed(2)}vw - 50%), calc(${(at.y * 100).toFixed(2)}vh - 100%))`);
    }
    this.toastT -= dt;
    this.toastEl.classList.toggle('on', this.toastT > 0);
    this.lessonT -= dt;
    this.lesson.classList.toggle('on', this.lessonT > 0);
    this.cardT -= dt;
    this.cardEl.classList.toggle('on', this.cardT > 0);
  }

  private cooldown(s: Slot, left: number, total: number, ok: boolean): void {
    setStyle(s.cd, '--k', `${left > 0 ? Math.ceil((left / total) * 100) : 0}%`);
    setText(s.sec, left > 0.95 ? String(Math.ceil(left)) : '');
    const ready = ok && left <= 0;
    s.el.classList.toggle('ready', ready);
    if (ready && !s.wasReady) {
      s.el.classList.remove('flash');
      void s.el.offsetWidth;
      s.el.classList.add('flash');
    }
    s.wasReady = ready;
  }

  private updateEffects(w: World): void {
    const p = w.player;
    const list: { icon: string; color: string; text: string }[] = [];
    for (const b of p.buffs) list.push({ icon: 'vial', color: ITEMS[b.id].color, text: `${Math.ceil(b.t)}` });
    const names = { burn: ['fire', '#ff8a4a'], chill: ['frost', '#9adfff'], poison: ['poison', '#b4e45a'], bleed: ['heart', '#ff5a5a'] } as const;
    for (const id of Object.keys(p.status) as (keyof typeof names)[]) list.push({ icon: names[id][0], color: names[id][1], text: `${Math.ceil(p.status[id]!.t)}` });
    if (p.chain >= 2 && w.stats.comboStack > 0) list.push({ icon: 'momentum', color: '#ffb070', text: `x${Math.min(5, p.chain)}` });
    if (p.counterT > 0) list.push({ icon: 'cruelStrike', color: '#ffe08a', text: 'Counter' });
    const key = JSON.stringify(list);
    if (key === this.effectKey) return;
    this.effectKey = key;
    this.effects.replaceChildren(...list.map((e) => {
      const i = icon(e.icon, 20);
      i.style.color = e.color;
      return h('div.effect', i, e.text);
    }));
  }

  private updateBoss(w: World, dt: number): void {
    const b = w.boss;
    const on = !!b && b.state === 'fighting';
    this.boss.classList.toggle('on', on);
    if (!on || !b) return;
    const e = b.enemy;
    if (this.bossId !== e.id) {
      this.bossId = e.id;
      this.bGhost = 1;
      setText(this.bossName, `${tr(e.def.name)}, ${tr(e.def.boss!.title)}`);
      this.bossMarks.replaceChildren(...e.def.boss!.phases.slice(1).map((q) => h('div.mark', { style: `left:${q.at * 100}%` })));
    }
    const k = Math.max(0, e.hp / e.maxHp);
    this.bGhost = Math.max(k, this.bGhost - dt * 0.12);
    setStyle(this.bossHp, 'transform', `scaleX(${k.toFixed(3)})`);
    setStyle(this.bossGhost, 'transform', `scaleX(${this.bGhost.toFixed(3)})`);
    setStyle(this.bossPoise, 'transform', `scaleX(${(e.state === 'stagger' ? 0 : 1 - e.poise / e.def.poise).toFixed(2)})`);
  }

  deny(): void {
    this.lowFlash = 0.28;
  }

  toast(text: string, time = 3.4): void {
    setText(this.toastEl, text);
    this.toastT = time;
  }

  /** Teaching panel. `{action}` in the text becomes the key for the current device. */
  teach(title: string, text: string, time = 11): void {
    const parts = tr(text).split(/\{(\w+)\}/).map((t, i) => (i % 2 ? h('kbd', this.input.label(t as 'light')) : t));
    this.lesson.replaceChildren(h('h3', title), h('p', parts));
    this.lessonT = time;
  }

  hideLesson(): void {
    this.lessonT = 0;
  }

  card(title: string, sub: string, time = 3, cls = ''): void {
    this.cardEl.className = `card ${cls}`;
    this.cardEl.replaceChildren(h('h1', title), h('p', sub));
    void this.cardEl.offsetWidth;
    this.cardT = time;
  }

  /** The story goal, and below it the quests being done. */
  objective(title: string, text: string, quests: { title: string; note: string; ready: boolean }[] = []): void {
    const key = JSON.stringify([getLang(), title, text, quests]);
    if (this.quest.dataset.k === key) return;
    this.quest.dataset.k = key;
    this.quest.replaceChildren(...(title ? [h('h3', title), h('p', text)] : []), ...quests.map((q) => h('div.side', { class: q.ready ? 'ready' : '' }, h('span', q.title), h('b', q.note))));
  }

  loot(l: Loot): void {
    const d = lootLabel(l);
    const i = icon(d.icon, 20);
    i.style.color = d.color;
    // Several of the same thing in a row share one line.
    const n = l.t === 'mat' || l.t === 'item' ? l.n : 0;
    const old = n ? this.lines.find((o) => o.id === (l as { id: string }).id && o.el.isConnected) : undefined;
    if (old) {
      old.n += n;
      old.el.lastChild!.textContent = lootLabel({ ...l, n: old.n } as Loot).text;
      this.age(old.el);
      return;
    }
    const el = this.push(i, d.text);
    if (n) this.lines = [...this.lines.filter((o) => o.el.isConnected), { id: (l as { id: string }).id, n, el }];
  }

  push(i: SVGElement, text: string): HTMLElement {
    const el = h('div', i, text);
    this.feed.append(el);
    while (this.feed.children.length > 7) this.feed.firstElementChild!.remove();
    this.age(el);
    return el;
  }

  /** Fades a line out after a while; starts over when it is called again. */
  private age(el: HTMLElement): void {
    el.classList.remove('old');
    const mark = String((this.ages = this.ages + 1));
    el.dataset.age = mark;
    setTimeout(() => el.dataset.age === mark && el.classList.add('old'), 3600);
    setTimeout(() => el.dataset.age === mark && el.remove(), 4200);
  }

  /** Forgets what is on show, so that all of it is written again in the new language. */
  relabel(): void {
    this.effectKey = '';
    this.clear();
  }

  clear(): void {
    this.toastT = this.lessonT = this.cardT = 0;
    this.feed.replaceChildren();
    this.bossId = -1;
    this.boss.classList.remove('on');
    this.prompt.classList.add('off');
  }
}
