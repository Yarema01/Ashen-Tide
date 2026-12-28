import { ARMORS, ITEMS, MATERIALS, RUNES } from '../data/items';
import { LEVELS } from '../data/levels';
import { EXTRA_SLOT_AT, FUSE_COUNT, ORE_STOCK, RECIPES, SMELT, SMITH_STOCK, TEMPERS } from '../data/shops';
import { TALK } from '../data/story';
import { WEAPONS } from '../data/weapons';
import type { Game } from '../game';
import { armorDefense, deriveStats, hasFlag } from '../sim/profile';
import * as trade from '../sim/trade';
import { quote, tr } from '../i18n';
import { h } from './dom';
import { runeColor } from './hud';
import { icon } from './icons';
import { confirmScreen } from './menus';
import { armorName, armorStats, packScreen, points, weaponName, weaponStats } from './pack';
import type { Screen } from './screens';
import { affordable, price, priceList, purse, row, stat, tabbedScreen, type Tab } from './tabs';

const line = (g: Game, npc: string): HTMLElement => h('p.says', quote(tr(TALK[npc].lines(g.profile))));

// ------------------------------------------------------------------ smith

export function smithScreen(g: Game): Screen {
  const p = g.profile;
  const done = (sound: string, redraw: () => void): void => {
    g.audio.play(sound);
    g.refresh();
    redraw();
  };
  let forging = p.equipped[p.hand] ?? 0;
  const forgeTab: Tab = {
    id: 'forge', name: 'Forge',
    draw(redraw) {
      const w = p.weapons[forging];
      const cost = trade.forgeCost(w);
      const next = { ...w, level: w.level + 1 };
      const better = trade.slotCount(next) > trade.slotCount(w);
      return [
        h('div.col.scroll', line(g, 'smith'), p.weapons.map((o, i) => row({ id: `w${i}`, icon: WEAPONS[o.id].kind, title: weaponName(o), note: o.level >= 10 ? 'As good as it gets' : tr('Forge to +{n}', { n: o.level + 1 }), on: i === forging, first: i === forging, right: o.level >= 10 ? null : price(g, trade.forgeCost(o)!), click: () => { forging = i; redraw(); } }))),
        h('div.col.detail.scroll', h('h2', weaponName(w)),
          cost
            ? [h('p.lore', tr('After forging: +{n}', { n: next.level })), weaponStats(g, next, w), better ? h('p.perk', tr('At +{n} the blade takes a second rune.', { n: EXTRA_SLOT_AT })) : null, h('h3', 'Needs'), priceList(g, cost),
              h('div.actions', h('button.btn.primary', { 'data-id': 'forge', 'data-sound': 'none', disabled: !affordable(g, cost), onclick: () => { if (trade.forge(p, forging)) done('forge', redraw); } }, tr('Forge to +{n}', { n: next.level })))]
            : [h('p.lore', 'Orla turns it over twice and hands it back. There is nothing left to improve.'), weaponStats(g, w, w)]),
      ];
    },
  };
  let making = Object.keys(RECIPES)[0];
  const makeTab: Tab = {
    id: 'make', name: 'Special orders',
    draw(redraw) {
      const known = Object.keys(RECIPES).filter((id) => hasFlag(p, RECIPES[id].flag));
      if (!known.length) return [h('div.col', h('p.says', '“Bring me something that used to belong to a monster. A big one. Then we will talk.”'))];
      if (!known.includes(making)) making = known[0];
      const cost = trade.recipeCost(making);
      const owned = p.weapons.some((w) => w.id === making);
      const made = trade.newWeapon(making, trade.craftLevel(p));
      return [
        h('div.col.scroll', known.map((id) => row({ id: `c${id}`, icon: WEAPONS[id].kind, title: WEAPONS[id].name, note: WEAPONS[id].desc, on: id === making, first: id === making, right: p.weapons.some((w) => w.id === id) ? h('span.tag', 'Yours') : null, click: () => { making = id; redraw(); } }))),
        h('div.col.detail.scroll', h('h2', weaponName(made)), h('p.lore', WEAPONS[making].desc), h('p.perk', WEAPONS[making].perk?.text ?? ''), weaponStats(g, made), h('p.hint', 'Made one step below your best weapon, so your work is not lost.'),
          owned ? h('p.hint', 'You already have this one.') : [h('h3', 'Needs'), priceList(g, cost), h('div.actions', h('button.btn.primary', { 'data-id': 'craft', 'data-sound': 'none', disabled: !affordable(g, cost), onclick: () => { if (trade.craft(p, making)) done('forge', redraw); } }, 'Make it'))]),
      ];
    },
  };
  let tempering = p.equipped[p.hand] ?? 0;
  const temperTab: Tab = {
    id: 'temper', name: 'Tempers',
    draw(redraw) {
      const known = Object.values(TEMPERS).filter((t) => hasFlag(p, t.flag));
      if (!known.length) return [h('div.col', h('p.says', '“A temper is a promise you make to the steel. Come back when you have something to promise.”'))];
      const w = p.weapons[tempering];
      return [
        h('div.col.scroll', h('p.hint', 'One temper fits each weapon. A new one takes the place of the old one.'),
          p.weapons.map((o, i) => row({ id: `w${i}`, icon: WEAPONS[o.id].kind, title: weaponName(o), note: o.temper ? TEMPERS[o.temper].name : 'No temper yet', on: i === tempering, first: i === tempering, click: () => { tempering = i; redraw(); } }))),
        h('div.col.detail.scroll', h('h2', weaponName(w)), known.map((t) => {
          const cost = trade.temperCost(t.id);
          const here = w.temper === t.id;
          return row({ id: `t${t.id}`, icon: 'fire', color: '#ff9a50', title: t.name, note: t.desc, on: here, disabled: here || !affordable(g, cost), right: here ? h('span.tag', 'In the steel') : price(g, cost), sound: 'none', click: () => { if (trade.temper(p, tempering, t.id)) done('forge', redraw); } });
        })),
      ];
    },
  };
  let plating = p.armor;
  const armorTab: Tab = {
    id: 'armor', name: 'Armor',
    draw(redraw) {
      const cost = trade.armorCost(p, plating);
      const level = p.armorLevels[plating] ?? 0;
      const taken = (n: number): number => 100 / (100 + n);
      const now = armorDefense(p, plating);
      const next = armorDefense({ ...p, armorLevels: { ...p.armorLevels, [plating]: level + 1 } }, plating);
      return [
        h('div.col.scroll', p.armors.map((id) => {
          const c = trade.armorCost(p, id);
          return row({ id: `a${id}`, icon: 'armor', title: armorName(p, id), note: c ? tr('Forge to +{n}', { n: (p.armorLevels[id] ?? 0) + 1 }) : 'As good as it gets', on: id === plating, first: id === plating, right: c ? price(g, c) : null, click: () => { plating = id; redraw(); } });
        })),
        h('div.col.detail.scroll', h('h2', armorName(p, plating)), h('p.lore', ARMORS[plating].desc),
          h('div.stats', stat('Defence', `${now}`), stat('Damage taken', `${Math.round(taken(now) * 100)}%`),
            cost ? stat('After the work', `${Math.round(taken(next) * 100)}%`, taken(now), taken(next), false) : null),
          cost
            ? [h('h3', 'Needs'), priceList(g, cost), h('div.actions', h('button.btn.primary', { 'data-id': 'plate', 'data-sound': 'none', disabled: !affordable(g, cost), onclick: () => { if (trade.forgeArmor(p, plating)) done('forge', redraw); } }, tr('Forge to +{n}', { n: level + 1 })))]
            : h('p.hint', 'Orla raps it with a knuckle. It rings like a bell.')),
      ];
    },
  };
  let goods = '';
  const buyTab: Tab = {
    id: 'buy', name: 'Buy',
    draw(redraw) {
      const stock = SMITH_STOCK.filter((s) => !s.flag || hasFlag(p, s.flag));
      const ore = ORE_STOCK.filter((s) => !s.flag || hasFlag(p, s.flag));
      const melt = SMELT.filter((s) => !s.flag || hasFlag(p, s.flag));
      if (!goods) goods = stock[0].id;
      const has = (id: string): boolean => p.armors.includes(id) || p.weapons.some((w) => w.id === id);
      const item = stock.find((s) => s.id === goods);
      const right = h('div.col.detail.scroll');
      if (item) {
        const def = item.t === 'weapon' ? WEAPONS[item.id] : ARMORS[item.id];
        const cost = { gold: def.price!, mats: {} };
        right.append(h('h2', def.name), h('p.lore', def.desc), item.t === 'weapon' ? weaponStats(g, trade.newWeapon(item.id)) : armorStats(g, item.id),
          has(item.id) ? h('p.hint', 'You already have this.') : h('div.actions', h('button.btn.primary', { 'data-id': 'buy', 'data-sound': 'none', disabled: !affordable(g, cost), onclick: () => { if (item.t === 'weapon' ? trade.buyWeapon(p, item.id) : trade.buyArmor(p, item.id)) done('buy', redraw); } }, tr('Buy for {n} gold', { n: def.price! }))));
      } else {
        const o = ore.find((s) => s.id === goods)!;
        const cost = { gold: o.price, mats: {} };
        right.append(h('h2', MATERIALS[o.id].name), h('p.lore', MATERIALS[o.id].desc), h('p.hint', tr('You have {n}.', { n: p.materials[o.id] ?? 0 })), h('div.actions', h('button.btn.primary', { 'data-id': 'buy', 'data-sound': 'none', disabled: !affordable(g, cost), onclick: () => { if (trade.buyOre(p, o.id)) done('buy', redraw); } }, tr('Buy one for {n} gold', { n: o.price }))));
      }
      return [
        h('div.col.scroll', h('h3', 'Arms and armor'),
          stock.map((s) => row({ id: `g${s.id}`, icon: s.t === 'weapon' ? WEAPONS[s.id].kind : 'armor', title: (s.t === 'weapon' ? WEAPONS : ARMORS)[s.id].name, on: goods === s.id, first: goods === s.id, right: has(s.id) ? h('span.tag', 'Yours') : price(g, { gold: (s.t === 'weapon' ? WEAPONS : ARMORS)[s.id].price!, mats: {} }), click: () => { goods = s.id; redraw(); } })),
          h('h3', 'Ore'),
          ore.map((s) => row({ id: `g${s.id}`, icon: 'ore', color: MATERIALS[s.id].color, title: MATERIALS[s.id].name, on: goods === s.id, right: price(g, { gold: s.price, mats: {} }), click: () => { goods = s.id; redraw(); } })),
          melt.length ? h('h3', 'Smelting') : null,
          melt.map((s) => {
            const cost = { gold: s.gold, mats: { [s.from]: s.n } };
            return row({ id: `s${s.to}`, icon: 'fire', color: MATERIALS[s.to].color, title: MATERIALS[s.to].name, note: tr('Melt {n} of {name} into one.', { n: s.n, name: tr(MATERIALS[s.from].name) }), disabled: !affordable(g, cost), right: price(g, cost), sound: 'none', click: () => { if (trade.smelt(p, s.to)) done('forge', redraw); } });
          })),
        right,
      ];
    },
  };
  return tabbedScreen(g, 'Orla, smith', [forgeTab, makeTab, temperTab, armorTab, buyTab], 'forge', () => [purse(g)]);
}

// ------------------------------------------------------------------ alchemist

export function alchemistScreen(g: Game): Screen {
  const p = g.profile;
  const done = (sound: string, redraw: () => void): void => {
    g.audio.play(sound);
    g.refresh();
    redraw();
  };
  const tonics: Tab = {
    id: 'tonics', name: 'Tonics',
    draw(redraw) {
      return [h('div.col.scroll.single', line(g, 'alchemist'), Object.values(ITEMS).map((o, i) => row({
        id: `t${o.id}`, icon: 'vial', color: o.color, title: o.name, note: `${tr(o.desc)} ${tr('You have {n}.', { n: p.items[o.id] ?? 0 })}`, first: i === 0, sound: 'none',
        disabled: p.gold < o.price, right: price(g, { gold: o.price, mats: {} }), click: () => { if (trade.buyItem(p, o.id)) done('buy', redraw); },
      })), h('p.hint', 'Keep one ready in your pack to drink it with a single key.'))];
    },
  };
  const flask: Tab = {
    id: 'flask', name: 'Flask',
    draw(redraw) {
      const charge = trade.chargeCost(p);
      const strong = trade.potencyCost(p);
      return [h('div.col.scroll.single', h('div.stats', stat('Drinks', `${p.flask.max}`), stat('Each heals', tr('{n}% of your health', { n: Math.round(deriveStats(p).flaskHeal * 100) }))),
        row({ id: 'charge', icon: 'flask', color: '#ff9a80', title: 'A bigger flask', note: charge ? 'One more drink before you must rest.' : 'Pell has no bigger glass.', disabled: !charge || !affordable(g, charge), right: charge ? price(g, charge) : null, sound: 'none', click: () => { if (trade.buyCharge(p)) done('buy', redraw); } }),
        row({ id: 'potency', icon: 'heart', color: '#ff9a80', title: 'Stronger oil', note: strong ? 'Every drink heals 8% more of your health.' : 'It is as strong as you can stand.', disabled: !strong || !affordable(g, strong), right: strong ? price(g, strong) : null, sound: 'none', click: () => { if (trade.buyPotency(p)) done('drink', redraw); } }),
        strong ? h('div', h('h3', 'Stronger oil needs'), priceList(g, strong)) : null)];
    },
  };
  const runes: Tab = {
    id: 'runes', name: 'Fuse runes',
    draw(redraw) {
      const list = Object.values(RUNES).filter((r) => (p.runes[r.id] ?? 0) > 0);
      return [h('div.col.scroll.single', h('p.says', '“Three of a kind, a little gold, and stand back.”'),
        list.map((r, i) => {
          const cost = trade.fuseCost(r.id);
          const n = p.runes[r.id];
          return row({ id: `r${r.id}`, icon: r.element, color: runeColor(r.element), title: `${tr(r.name)} x${n}`, note: !cost ? 'This is the strongest there is.' : n < FUSE_COUNT ? tr('{n} more needed to fuse.', { n: FUSE_COUNT - n }) : tr('Becomes {name}. {desc}', { name: tr(RUNES[`${r.element}${r.tier + 1}`].name), desc: tr(RUNES[`${r.element}${r.tier + 1}`].desc) }), first: i === 0, disabled: !cost || n < FUSE_COUNT || !affordable(g, cost), right: cost ? price(g, cost) : null, sound: 'none', click: () => { if (trade.fuseRunes(p, r.id)) done('chargeFull', redraw); } });
        }),
        list.length ? h('p.hint', 'Runes set in a weapon are not counted here.') : h('p.hint', 'You carry no loose runes.'))];
    },
  };
  return tabbedScreen(g, 'Pell, alchemist', [tonics, flask, runes], 'tonics', () => [purse(g)]);
}

// ------------------------------------------------------------------ trainer

export function trainerScreen(g: Game): Screen {
  const p = g.profile;
  const cost = trade.respecCost(p);
  const spent = Object.values(p.skills).reduce((a, b) => a + b, 0);
  const s: Screen = {
    el: h('div.screen.dim', h('div.panel.pausebox.widebox', h('h2', 'Warden Ruane'), line(g, 'trainer'), h('div.list',
      h('button.btn', { 'data-first': true, onclick: () => { g.screens.close(s); g.screens.push(packScreen(g, 'skills')); } }, tr('Spend skill points ({n})', { n: p.points })),
      h('button.btn', { disabled: !spent || p.gold < cost.gold, onclick: () => g.screens.push(confirmScreen(g, 'Start again?', tr('Ruane helps you unlearn everything. You get {points} back for {gold} gold.', { points: points(spent), gold: cost.gold }), 'Forget all skills', () => {
        trade.respec(p);
        g.refresh();
        g.audio.play('timeSlow');
        g.screens.close(s);
        g.screens.push(packScreen(g, 'skills'));
      })) }, spent ? tr('Forget all skills ({n} gold)', { n: cost.gold }) : 'Forget all skills (none learned)'),
      h('button.btn', { onclick: () => { g.screens.close(s); void g.travel('arena', 'start'); } }, 'Go to the Sparring Ground'),
      h('button.btn', { onclick: () => g.screens.close(s) }, 'Goodbye')))),
  };
  return s;
}

// ------------------------------------------------------------------ lamps

export function restScreen(g: Game, lamp: string): Screen {
  const p = g.profile;
  const here = `${g.world!.level.def.id}/${lamp}`;
  const name = g.world!.level.def.lamps.find((l) => l.id === lamp)!.name;
  const s: Screen = { el: h('div') };
  const go = (level: string, id: string): void => {
    g.screens.close(s);
    p.home = { level, lamp: id };
    void g.travel(level, id);
  };
  const others = Object.values(LEVELS).filter((l) => l.kind !== 'arena').flatMap((l) => l.lamps.filter((o) => p.lamps.includes(`${l.id}/${o.id}`) && `${l.id}/${o.id}` !== here).map((o) => ({ l, o })));
  const li = icon('lamp', 40);
  li.style.color = '#ffc65c';
  s.el = h('div.screen.dim', h('div.panel.pausebox.widebox', h('div.lamphead', li, h('h2', name)), h('p.says', 'Your wounds close. The flask is full again.'),
    h('div.list',
      h('button.btn', { 'data-first': true, onclick: () => g.screens.close(s) }, 'Get up'),
      h('button.btn', { onclick: () => g.screens.push(packScreen(g, 'gear')) }, 'Open pack'),
      h('button.btn', { onclick: () => g.screens.push(packScreen(g, 'skills')) }, p.points ? tr('Skills ({n} to spend)', { n: p.points }) : 'Skills')),
    h('h3', 'Travel by lamplight'),
    others.length ? h('div.list.scroll.lamps', others.map(({ l, o }) => row({ id: `${l.id}/${o.id}`, icon: 'lamp', color: '#ffc65c', title: o.name, note: l.name, click: () => go(l.id, o.id) }))) : h('p.hint', 'Light more lamps to travel between them.')));
  return s;
}
