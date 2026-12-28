import { QUESTS, type QuestDef } from '../data/quests';
import { grantXp } from './combat';
import type { Enemy } from './entities';
import { addCount, hasFlag, setFlag, type Profile } from './profile';
import type { World } from './world';

const list = Object.values(QUESTS);

export const isDone = (p: Profile, id: string): boolean => hasFlag(p, `questDone:${id}`);
export const isActive = (p: Profile, id: string): boolean => hasFlag(p, `quest:${id}`) && !isDone(p, id);
export const isOpen = (p: Profile, q: QuestDef): boolean => !hasFlag(p, `quest:${q.id}`) && q.requires.every((f) => hasFlag(p, f));
export const activeQuests = (p: Profile): QuestDef[] => list.filter((q) => isActive(p, q.id));
export const doneQuests = (p: Profile): QuestDef[] => list.filter((q) => isDone(p, q.id));

/** How far along a quest is, out of how much. */
export function questProgress(p: Profile, q: QuestDef): { n: number; of: number } {
  const g = q.goal;
  if (g.t === 'find') return { n: g.keys.filter((k) => p.keys.includes(k)).length, of: g.keys.length };
  const n = g.t === 'bring' ? (p.materials[g.mat] ?? 0) : (p.quests[q.id] ?? 0);
  return { n: Math.min(n, g.n), of: g.n };
}

export function isReady(p: Profile, q: QuestDef): boolean {
  const s = questProgress(p, q);
  return isActive(p, q.id) && s.n >= s.of;
}

/** What someone has to say about quests: one to take back, one to offer, or one being waited for. */
export function questFor(p: Profile, npc: string): { q: QuestDef; state: 'ready' | 'open' | 'waiting' } | null {
  const mine = list.filter((q) => q.npc === npc);
  const ready = mine.find((q) => isReady(p, q));
  if (ready) return { q: ready, state: 'ready' };
  const open = mine.find((q) => isOpen(p, q));
  if (open) return { q: open, state: 'open' };
  const waiting = mine.find((q) => isActive(p, q.id));
  return waiting ? { q: waiting, state: 'waiting' } : null;
}

/** Whether something placed for a quest is in the world right now. Things without a quest always are. */
export const isPlaced = (p: Profile, quest: string | undefined): boolean => !quest || isActive(p, quest);

export function startQuest(p: Profile, id: string): boolean {
  return !!QUESTS[id] && isOpen(p, QUESTS[id]) && setFlag(p, `quest:${id}`);
}

/** Takes what was asked for and pays the reward. */
export function finishQuest(w: World, id: string): boolean {
  const p = w.profile;
  const q = QUESTS[id];
  if (!q || !isReady(p, q)) return false;
  if (q.goal.t === 'bring') addCount(p.materials, q.goal.mat, -q.goal.n);
  setFlag(p, `questDone:${id}`);
  delete p.quests[id];
  for (const l of q.reward) w.collect(l, w.player.x, w.player.z);
  grantXp(w, q.xp);
  w.refreshStats();
  w.emit({ e: 'questDone', id });
  return true;
}

export function questKill(w: World, e: Enemy): void {
  if (e.summoned || w.trial) return;
  const p = w.profile;
  const placedFor = w.level.def.enemies[e.slot]?.quest;
  for (const q of activeQuests(p)) {
    const g = q.goal;
    if (!((g.t === 'slay' && g.enemy === e.def.id) || (g.t === 'hunt' && placedFor === q.id)) || isReady(p, q)) continue;
    addCount(p.quests, q.id, 1);
    announce(w, q);
  }
}

/** Tells the player about something they just picked up. */
export function questFound(w: World, id: string): void {
  for (const q of activeQuests(w.profile)) {
    const g = q.goal;
    if (g.t === 'find' ? g.keys.includes(id) : g.t === 'bring' && g.mat === id && (w.profile.quests[q.id] ?? 0) < g.n) {
      const s = questProgress(w.profile, q);
      // Remembers the best count, so spending and finding again does not repeat the message.
      if (g.t === 'bring') {
        if (s.n <= (w.profile.quests[q.id] ?? 0)) continue;
        w.profile.quests[q.id] = s.n;
      }
      announce(w, q);
    }
  }
}

function announce(w: World, q: QuestDef): void {
  const s = questProgress(w.profile, q);
  w.emit({ e: 'quest', id: q.id, n: s.n, of: s.of });
}
