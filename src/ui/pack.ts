import { BESTIARY, STUDY } from '../data/bestiary';
import { DEEDS } from '../data/deeds';
import { DYES } from '../data/dyes';
import { ENEMIES } from '../data/enemies';
import { ARMORS, ITEMS, MATERIALS, RUNES } from '../data/items';
import { LEVELS } from '../data/levels';
import { QUESTS } from '../data/quests';
import { SKILLS, TREES } from '../data/skills';
import { TEMPERS } from '../data/shops';
import { BALANCE } from '../data/balance';
import type { TreeId, WeaponKind } from '../data/types';
import { WEAPONS } from '../data/weapons';
import type { Game } from '../game';
import { deriveStats, heldWeapon, rank, xpForLevel, type Profile, type WeaponItem } from '../sim/profile';
import { activeQuests, doneQuests, questProgress } from '../sim/quests';
import { assignSkill, equipWeapon, learn, setRune, skillBlock, spentIn, useDye, wearArmor } from '../sim/trade';
import { fixed, plural, tr } from '../i18n';
import { h } from './dom';
import { runeColor } from './hud';
import { icon } from './icons';
import { formatTime, noteScreen } from './menus';
import type { Screen } from './screens';
import { purse, row, stat, tabbedScreen, type Tab } from './tabs';

const KIND = { longsword: 'Longsword', twin: 'Twin blades', great: 'Greatsword', harpoon: 'Harpoon', spear: 'Spear' } as const;
const PACE = { longsword: 'Balanced', twin: 'Very fast', great: 'Slow and heavy', harpoon: 'Long reach', spear: 'Quick and long' } as const;
export const weaponName = (w: WeaponItem): string => `${tr(WEAPONS[w.id].name)}${w.level ? ` +${w.level}` : ''}`;
export const armorName = (p: Profile, id: string): string => `${tr(ARMORS[id].name)}${p.armorLevels[id] ? ` +${p.armorLevels[id]}` : ''}`;
/** "1 point", "2 points". */
export const points = (n: number): string => `${n} ${plural(n, ['point', 'points'], ['очко', 'очки', 'очок'])}`;
const pct = (n: number): string => `${Math.round(n * 100)}%`;

/** Damage, crit and feel of a weapon next to the one being held. */
export function weaponStats(g: Game, w: WeaponItem, base: WeaponItem = heldWeapon(g.profile)): HTMLElement {
  const a = deriveStats(g.profile, base);
  const b = deriveStats(g.profile, w);
  const same = base === w;
  const cmp = (x: number): number | undefined => (same ? undefined : x);
  return h('div.stats',
    stat('Damage per cut', `${Math.round(b.damage * b.moves.light[0].dmg)}`, cmp(a.damage * a.moves.light[0].dmg), b.damage * b.moves.light[0].dmg),
    stat('Heavy attack', `${Math.round(b.damage * (b.moves.charged ?? b.moves.heavy).dmg * ((b.moves.charged ?? b.moves.heavy).hits ?? 1))}`, cmp(a.damage * (a.moves.charged ?? a.moves.heavy).dmg * ((a.moves.charged ?? a.moves.heavy).hits ?? 1)), b.damage * (b.moves.charged ?? b.moves.heavy).dmg * ((b.moves.charged ?? b.moves.heavy).hits ?? 1)),
    stat('Critical chance', pct(b.crit), cmp(a.crit), b.crit),
    stat('Block strength', pct(b.moves.guard.reduction), cmp(a.moves.guard.reduction), b.moves.guard.reduction),
    stat('Pace', PACE[WEAPONS[w.id].kind]));
}

export function armorStats(g: Game, id: string): HTMLElement {
  const a = deriveStats(g.profile);
  const b = deriveStats(g.profile, undefined, id);
  const same = id === g.profile.armor;
  const cmp = (x: number): number | undefined => (same ? undefined : x);
  return h('div.stats',
    stat('Damage taken', pct(100 / (100 + b.defense)), cmp(100 / (100 + a.defense)), 100 / (100 + b.defense), false),
    stat('Dodge distance', tr('{n} m', { n: fixed(b.dodgeDistance, 1) }), cmp(a.dodgeDistance), b.dodgeDistance),
    stat('Dodge cost', `${Math.round(b.dodgeStamina)}`, cmp(a.dodgeStamina), b.dodgeStamina, false),
    stat('Walking speed', pct(b.speed / 5.7), cmp(a.speed), b.speed),
    stat('Stamina recovery', pct(b.staminaRegen / 42), cmp(a.staminaRegen), b.staminaRegen),
    stat('Steadiness', `${b.poise}`, cmp(a.poise), b.poise));
}

type Sel = { t: 'weapon'; i: number } | { t: 'armor'; id: string } | { t: 'tonic'; id: string } | { t: 'mat'; id: string };

function gearTab(g: Game): Tab {
  let sel: Sel = { t: 'weapon', i: g.profile.equipped[g.profile.hand] ?? 0 };
  /** Rune slot being filled, if any. */
  let slot: number | null = null;
  const changed = (redraw: () => void): void => {
    g.refresh();
    redraw();
  };
  return {
    id: 'gear', name: 'Gear',
    draw(redraw) {
      const p = g.profile;
      const pick = (s: Sel) => () => {
        sel = s;
        slot = null;
        redraw();
      };
      const left = h('div.col.scroll',
        h('h3', 'Weapons'),
        p.weapons.map((w, i) => {
          const hand = p.equipped.indexOf(i);
          return row({
            id: `w${i}`, icon: WEAPONS[w.id].kind, title: weaponName(w), note: KIND[WEAPONS[w.id].kind], first: sel.t === 'weapon' && sel.i === i,
            on: sel.t === 'weapon' && sel.i === i, right: hand >= 0 ? h('span.tag', hand === 0 ? 'First hand' : 'Second hand') : null, click: pick({ t: 'weapon', i }),
          });
        }),
        h('h3', 'Armor'),
        p.armors.map((id) => row({ id: `a${id}`, icon: 'armor', title: armorName(p, id), note: `${ARMORS[id].weight[0].toUpperCase()}${ARMORS[id].weight.slice(1)} armor`, on: sel.t === 'armor' && sel.id === id, right: p.armor === id ? h('span.tag', 'Worn') : null, click: pick({ t: 'armor', id }) })),
        Object.keys(p.items).length ? h('h3', 'Tonics') : null,
        Object.entries(p.items).map(([id, n]) => row({ id: `t${id}`, icon: 'vial', color: ITEMS[id].color, title: `${tr(ITEMS[id].name)} x${n}`, note: ITEMS[id].desc, on: sel.t === 'tonic' && sel.id === id, right: p.tonic === id ? h('span.tag', 'Ready') : null, click: pick({ t: 'tonic', id }) })),
        h('h3', 'Materials'),
        Object.keys(p.materials).length
          ? h('div.mats', Object.keys(MATERIALS).filter((id) => p.materials[id] > 0).map((id) => {
              const i = icon(MATERIALS[id].icon, 24);
              i.style.color = MATERIALS[id].color;
              return h('button.btn.mat', { 'data-id': `m${id}`, class: sel.t === 'mat' && sel.id === id ? 'on' : '', title: MATERIALS[id].name, onclick: pick({ t: 'mat', id }) }, i, `${p.materials[id]}`);
            }))
          : h('p.hint', 'Enemies and chests give ore and parts for the forge.'));

      const right = h('div.col.detail.scroll');
      if (sel.t === 'weapon' && p.weapons[sel.i]) {
        const index = sel.i;
        const w = p.weapons[index];
        const def = WEAPONS[w.id];
        right.append(
          h('h2', weaponName(w)), h('p.lore', def.desc), def.perk ? h('p.perk', def.perk.text) : '',
          w.temper ? h('p.perk', tr('{name} temper: {desc}', { name: tr(TEMPERS[w.temper].name), desc: tr(TEMPERS[w.temper].desc) })) : '',
          weaponStats(g, w),
          h('div.actions',
            h('button.btn.solid', { 'data-id': 'hand1', disabled: p.equipped[0] === index, onclick: () => { equipWeapon(p, index, 0); changed(redraw); } }, 'First hand'),
            h('button.btn.solid', { 'data-id': 'hand2', disabled: p.equipped[1] === index || (p.equipped[0] === index && p.equipped[1] === null), onclick: () => { equipWeapon(p, index, 1); changed(redraw); } }, 'Second hand')),
          h('h3', 'Runes'),
          h('div.runes', w.runes.map((r, i) => {
            const pic = icon(r ? RUNES[r].element : 'empty', 26);
            pic.style.color = r ? runeColor(RUNES[r].element) : 'var(--mute)';
            return h('button.btn.item', { 'data-id': `r${i}`, class: slot === i ? 'on' : '', onclick: () => { slot = slot === i ? null : i; redraw(); } }, h('span.pic', pic), h('span.what', h('b', r ? RUNES[r].name : 'Empty slot'), h('small', r ? RUNES[r].desc : 'Choose a rune')));
          })));
        if (w.runes.length < 3 && w.level < 5) right.append(h('p.hint', 'Another slot opens at +5.'));
        if (slot !== null) {
          const at = slot;
          const bag = Object.keys(RUNES).filter((id) => p.runes[id] > 0);
          right.append(h('h3', 'Runes you carry'), h('div.runebag',
            w.runes[at] ? h('button.btn.item', { 'data-id': 'out', onclick: () => { setRune(p, index, at, null); slot = null; changed(redraw); } }, h('span.pic', icon('empty', 24)), h('span.what', h('b', 'Take the rune out'))) : null,
            bag.map((id) => {
              const clash = w.runes.some((r, i) => i !== at && r && RUNES[r].element === RUNES[id].element);
              return row({ id: `b${id}`, icon: RUNES[id].element, color: runeColor(RUNES[id].element), title: `${tr(RUNES[id].name)} x${p.runes[id]}`, note: clash ? 'This weapon already holds that element.' : RUNES[id].desc, disabled: clash, click: () => { setRune(p, index, at, id); slot = null; changed(redraw); } });
            }),
            bag.length ? null : h('p.hint', 'You carry no loose runes. Look in chests.')));
        }
      } else if (sel.t === 'armor') {
        const { id } = sel;
        const a = ARMORS[id];
        right.append(h('h2', armorName(p, id)), h('p.lore', a.desc), armorStats(g, id),
          h('div.actions', h('button.btn.solid', { 'data-id': 'wear', disabled: p.armor === id, onclick: () => { wearArmor(p, id); changed(redraw); } }, p.armor === id ? 'Worn' : 'Wear')),
          h('h3', 'Dye'),
          h('p.hint', 'Buy a dye once, then change it as often as you like. It colours whatever you wear.'),
          h('div.actions',
            h('button.btn.solid', { 'data-id': 'dye-none', disabled: !p.dye, onclick: () => { useDye(p, null); changed(redraw); } }, 'No dye'),
            Object.values(DYES).map((d) => h('button.btn.solid', {
              'data-id': `dye-${d.id}`, disabled: p.dye === d.id || (!p.dyes.includes(d.id) && p.gold < d.price),
              onclick: () => { if (useDye(p, d.id)) changed(redraw); },
            }, h('span', { style: `display:inline-block;width:.8em;height:.8em;margin-right:.4em;background:#${d.colors.cloth.toString(16).padStart(6, '0')}` }),
            p.dyes.includes(d.id) ? tr(d.name) : tr('{name}: {n} gold', { name: tr(d.name), n: d.price })))));
      } else if (sel.t === 'tonic' && ITEMS[sel.id]) {
        const { id } = sel;
        right.append(h('h2', ITEMS[id].name), h('p.lore', ITEMS[id].desc), h('p.hint', 'The ready tonic is one key press away in a fight.'),
          h('div.actions', h('button.btn.solid', { 'data-id': 'ready', disabled: p.tonic === id, onclick: () => { p.tonic = id; changed(redraw); } }, p.tonic === id ? 'Ready' : 'Keep ready')));
      } else if (sel.t === 'mat') {
        right.append(h('h2', MATERIALS[sel.id].name), h('p.lore', MATERIALS[sel.id].desc), h('p.hint', 'Orla in Saltmere uses this at the forge.'));
      }
      return [left, right];
    },
  };
}

const ROW_OF: Record<number, number> = { 0: 0, 2: 1, 3: 2, 5: 3, 6: 3 };

function skillsTab(g: Game): Tab {
  let sel = 'keenEdge';
  /** Which weapon tree is on show. Starts on the weapon in hand. */
  let kind: WeaponKind = WEAPONS[heldWeapon(g.profile).id].kind;
  return {
    id: 'skills', name: 'Skills', mark: () => g.profile.points > 0,
    draw(redraw) {
      const p = g.profile;
      const tree = (t: TreeId): HTMLElement => {
        const list = Object.values(SKILLS).filter((s) => s.tree === t);
        const x = (c: number): number => 16.7 + c * 33.3;
        const y = (tier: number): number => 11 + ROW_OF[tier] * 24.5;
        const lines = list.filter((s) => s.requires).map((s) => {
          const from = SKILLS[s.requires!];
          return `<line x1="${x(from.col)}" y1="${y(from.tier)}" x2="${x(s.col)}" y2="${y(s.tier)}" stroke="${rank(p, from.id) ? TREES[t].color : 'rgba(200,210,205,.25)'}" stroke-width="0.9" vector-effect="non-scaling-stroke" style="stroke-width:2.5px"/>`;
        }).join('');
        const box = h('div.tree', { style: `--tone:${TREES[t].color}` },
          h('h3', TREES[t].name, h('small', points(spentIn(p, t)))), h('p', TREES[t].motto),
          t in KIND ? h('div.kinds', (Object.keys(KIND) as WeaponKind[]).map((k) => h('button.btn.solid', {
            'data-id': `t${k}`, class: k === t ? 'on' : '', title: KIND[k], 'aria-label': KIND[k],
            onclick: () => { kind = k; sel = Object.values(SKILLS).find((s) => s.tree === k)!.id; redraw(); },
          }, icon(k, 18)))) : null,
          h('div.nodes', h('div.lines', { html: `<svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>` }), list.map((s) => {
            const r = rank(p, s.id);
            const free = !skillBlock(p, s.id);
            const key = p.slots.indexOf(s.id);
            return h('button.btn.node', {
              'data-id': `s${s.id}`, 'data-first': sel === s.id, style: `left:${x(s.col)}%;top:${y(s.tier)}%`,
              class: `${r ? 'known' : ''} ${r >= s.ranks.length ? 'full' : ''} ${free ? 'free' : ''} ${sel === s.id ? 'on' : ''} ${s.active ? 'active' : ''}`,
              'aria-label': s.name,
              onclick: () => {
                if (sel === s.id && learn(p, s.id)) {
                  g.audio.play('levelUp', undefined, 0.6, 1.3);
                  g.refresh();
                }
                sel = s.id;
                redraw();
              },
            }, icon(s.icon ?? s.id, 30), h('span.pips', s.ranks.map((_, i) => h('i', { class: i < r ? 'on' : '' }))), key >= 0 ? h('kbd', g.keyFor(`skill${key + 1}`)) : null);
          })));
        return box;
      };
      const s = SKILLS[sel];
      const r = rank(p, sel);
      const why = skillBlock(p, sel);
      const detail = h('div.skilldetail',
        h('div', h('h2', s.name), h('p.lore', s.desc), s.active ? h('p.hint', tr('Active. {stamina} stamina, {cooldown} s to recharge.', { stamina: s.active.stamina, cooldown: s.active.cooldown })) : h('p.hint', s.mod ? tr('Works only while you hold this weapon type: {kind}.', { kind: tr(KIND[s.tree as WeaponKind]) }) : tr('Always on once learned.'))),
        h('div.ranks', s.ranks.map((t, i) => h('div', { class: i < r ? 'on' : '' }, h('b', `${i + 1}`), t))),
        h('div.actions',
          h('button.btn.primary', { 'data-id': 'learn', disabled: !!why, onclick: () => { if (learn(p, sel)) { g.audio.play('levelUp', undefined, 0.6, 1.3); g.refresh(); redraw(); } } }, why ?? (r ? 'Improve' : 'Learn')),
          s.active && r ? h('div.assign', h('span', 'Put on'), [0, 1, 2].map((i) => h('button.btn.solid', { 'data-id': `k${i}`, class: p.slots[i] === sel ? 'on' : '', onclick: () => { assignSkill(p, sel, i); g.refresh(); redraw(); } }, g.keyFor(`skill${i + 1}`)))) : null));
      return [h('div.trees', tree('blade'), tree('guard'), tree('tide'), tree('hunt'), tree(kind)), detail];
    },
  };
}

function mapTab(g: Game): Tab {
  return {
    id: 'map', name: 'Map',
    draw() {
      const w = g.world;
      if (!w || !g.map) return [h('p.hint', 'No map here.')];
      const c = h('canvas.fullmap', { width: 1360, height: 800 });
      const p = w.player;
      g.map.full(c, p.x, p.z, p.facing);
      const key = (color: string, text: string): HTMLElement => h('span', h('i', { style: `background:${color}` }), text);
      return [h('div.mapwrap', h('h3', w.level.def.name), c, h('div.legend', key('#ffc65c', 'Lit lamp'), key('#7fe0d4', 'Way out'), key('#e8b64c', 'Chest'), key('#c9a4ff', 'Quest'), key('#d8402f', 'Boss'), key('#ff8a5c', 'Locked door'), key('#58e0e6', 'Your lost gold')))];
    },
  };
}

function journalTab(g: Game): Tab {
  return {
    id: 'journal', name: 'Journal',
    draw() {
      const p = g.profile;
      const found = p.notes.map((key) => {
        const [level, id] = key.split('/');
        const n = LEVELS[level]?.notes.find((o) => o.id === id);
        return n ? { key, n, level: LEVELS[level].name } : null;
      }).filter((o) => o !== null);
      const st = deriveStats(p);
      const doing = activeQuests(p);
      const past = doneQuests(p);
      return [
        h('div.col.scroll', h('h3', 'Quests'),
          doing.map((q) => {
            const s = questProgress(p, q);
            const ready = s.n >= s.of;
            return h('div.quest-row', { class: ready ? 'ready' : '' }, h('b', q.title), h('span.tag', ready ? 'Ready' : `${s.n} / ${s.of}`), h('small', ready ? q.back : q.task));
          }),
          doing.length ? null : h('p.hint', 'The people of Saltmere may have work for you. A mark shows who wants to talk.'),
          past.length ? h('p.hint', tr('Quests finished: {n} of {all}', { n: past.length, all: Object.keys(QUESTS).length })) : null,
          h('h3', tr('Pages found: {n} of {all}', { n: found.length, all: Object.values(LEVELS).reduce((a, l) => a + l.notes.length, 0) })),
          found.length ? found.map((o) => row({ id: `n${o.key}`, icon: 'cloth', title: o.n.title, note: o.level, sound: 'page', click: () => g.screens.push(noteScreen(g, o.n.title, o.n.text)) })) : h('p.hint', 'Notes you read are kept here.')),
        h('div.col.detail', h('h3', 'You'), h('div.stats',
          stat('Level', `${p.level}`), stat('To the next level', p.level >= BALANCE.xp.max ? 'Done' : tr('{n} xp', { n: xpForLevel(p.level) - p.xp })), stat('Health', `${st.maxHp}`), stat('Stamina', `${st.maxStamina}`),
          stat('Flask heals', pct(st.flaskHeal)), stat('Parry window', tr('{n} s', { n: fixed(st.parryWindow, 2) })), stat('Critical damage', pct(st.critDamage))),
          h('h3', 'So far'), h('div.stats', stat('Time played', formatTime(p.stats.time)), stat('Enemies beaten', `${p.stats.kills}`), stat('Parries', `${p.stats.parries}`), stat('Deaths', `${p.stats.deaths}`), stat('Lamps lit', tr('{n} of {all}', { n: p.lamps.length, all: Object.values(LEVELS).reduce((a, l) => a + (l.kind === 'arena' ? 0 : l.lamps.length), 0) })))),
      ];
    },
  };
}

/** Where an enemy lives, from the levels themselves. */
const homes = (id: string): string[] =>
  Object.values(LEVELS).filter((l) => l.kind !== 'arena' && (l.boss?.type === id || l.enemies.some((e) => e.type === id && !e.quest) || l.encounters.some((n) => n.waves.flat().some((e) => e.type === id)))).map((l) => l.name);

function bestiaryTab(g: Game): Tab {
  const ids = Object.keys(BESTIARY);
  let sel = ids.find((id) => g.profile.bestiary[id]) ?? ids[0];
  return {
    id: 'bestiary', name: 'Bestiary',
    draw(redraw) {
      const { bestiary } = g.profile;
      const known = ids.filter((id) => bestiary[id]).length;
      const left = h('div.col.scroll', h('h3', tr('Enemies known: {n} of {all}', { n: known, all: ids.length })), ids.map((id) => {
        const e = ENEMIES[id];
        const n = bestiary[id] ?? 0;
        return row({ id: `e${id}`, icon: !n ? 'empty' : e.boss ? 'crown' : 'skull', color: e.boss && n ? '#ffd890' : undefined, title: n ? e.name : 'Not met yet', on: sel === id, first: sel === id, right: n ? h('span.tag', `${n}`) : null, click: () => { sel = id; redraw(); } });
      }));
      const e = ENEMIES[sel];
      const n = bestiary[sel] ?? 0;
      const right = h('div.col.detail.scroll');
      if (!n) right.append(h('h2', 'Not met yet'), h('p.hint', 'Put one to rest, and it is written down here.'));
      else {
        const names = (weak: boolean): string => (['fire', 'frost', 'poison', 'lightning'] as const).filter((r) => (weak ? (e.resist?.[r] ?? 0) < 0 : (e.resist?.[r] ?? 0) > 0)).map((r) => tr(ELEMENT[r])).join(', ');
        const need = e.boss ? 1 : STUDY;
        right.append(h('h2', e.name), e.boss ? h('p.perk', e.boss.title) : '', h('p.lore', BESTIARY[sel].text), h('div.stats', stat('Put to rest', `${n}`), stat('Lives in', homes(sel).map((o) => tr(o)).join(', '))));
        if (n < need) right.append(h('p.hint', tr('Put {n} more to rest to learn what it can and cannot bear.', { n: need - n })));
        else right.append(h('h3', 'Known to you'), h('div.stats', stat('Health', `${e.hp}`), stat('Weak to', names(true) || '–'), stat('Hard to hurt with', names(false) || '–')));
      }
      return [left, right];
    },
  };
}

const ELEMENT = { fire: 'Fire', frost: 'Frost', poison: 'Poison', lightning: 'Lightning' } as const;

function deedsTab(g: Game): Tab {
  return {
    id: 'deeds', name: 'Achievements',
    draw() {
      const p = g.profile;
      const card = (d: (typeof DEEDS)[number]): HTMLElement => {
        const done = p.deeds.includes(d.id);
        const hidden = d.secret && !done;
        const n = Math.min(d.of, Math.floor(d.count(p)));
        const pic = icon(hidden ? 'lock' : d.icon, 26);
        return h('div.deed', { class: done ? 'done' : '' }, pic, h('div', h('b', hidden ? 'Hidden' : d.name), h('small', hidden ? 'The story will show you.' : d.desc)), h('span.tag', done ? 'Done' : d.of > 1 ? `${n} / ${d.of}` : ''));
      };
      return [h('div.col.scroll', h('h3', tr('Achievements: {n} of {all}', { n: p.deeds.length, all: DEEDS.length })), h('div.deeds', DEEDS.map(card)))];
    },
  };
}

export function packScreen(g: Game, tab: string): Screen {
  return tabbedScreen(g, 'Pack', [gearTab(g), skillsTab(g), mapTab(g), journalTab(g), bestiaryTab(g), deedsTab(g)], tab, () => [purse(g), g.profile.points ? h('span.points', `${g.profile.points} ${plural(g.profile.points, ['skill point to spend', 'skill points to spend'], ['вільне очко навичок', 'вільні очки навичок', 'вільних очок навичок'])}`) : null]);
}
