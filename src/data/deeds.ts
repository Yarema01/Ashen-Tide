import type { Profile } from '../sim/profile';
import { recordKey } from '../sim/trial';
import { BESTIARY } from './bestiary';
import { LEVELS } from './levels';
import { QUESTS } from './quests';
import { TRIALS } from './trials';

export interface DeedDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  /** Reached when `count` gets to `of`. */
  of: number;
  count: (p: Profile) => number;
  /** Kept hidden until it is reached, because it gives the story away. */
  secret?: boolean;
}

type Count = DeedDef['count'];
const places = Object.values(LEVELS).filter((l) => l.kind !== 'arena');
const rested = (id: string): Count => (p) => p.bestiary[id] ?? 0;
const flag = (id: string): Count => (p) => (p.flags.includes(id) ? 1 : 0);
const quests: Count = (p) => Object.keys(QUESTS).filter((id) => p.flags.includes(`questDone:${id}`)).length;

/** Achievements. Once reached they stay, also in New Game+. */
export const DEEDS: DeedDef[] = [
  { id: 'captain', name: 'Man Overboard', desc: 'Put Captain Merrow to rest.', icon: 'crown', of: 1, count: rested('captain') },
  { id: 'mother', name: 'Weeding', desc: 'Put the Mother of Thorns to rest.', icon: 'crown', of: 1, count: rested('mother') },
  { id: 'keeper', name: 'End of the Watch', desc: 'Put the Keeper to rest.', icon: 'crown', of: 1, count: rested('keeper') },
  { id: 'yrsa', name: 'The Line Goes Slack', desc: 'Put Yrsa to rest.', icon: 'crown', of: 1, count: rested('yrsa') },
  { id: 'ilvane', name: 'Last Verse', desc: 'Put Queen Ilvane to rest.', icon: 'crown', of: 1, count: rested('ilvane') },
  { id: 'reefking', name: 'Pass the Butter', desc: 'Defeat the king of the crabs.', icon: 'shell', of: 1, count: rested('reefking') },
  { id: 'light', name: 'Remembered by Everyone', desc: 'Take the Keeper’s place.', icon: 'lamp', of: 1, count: flag('ending:light'), secret: true },
  { id: 'dark', name: 'Only Weather', desc: 'Break the lens.', icon: 'glass', of: 1, count: flag('ending:dark'), secret: true },
  { id: 'again', name: 'The Twelfth Ship', desc: 'Sail again after the end of the story.', icon: 'waveSlash', of: 1, count: (p) => p.cycle },
  { id: 'kills100', name: 'Gentle Hands', desc: 'Lay 100 enemies to rest.', icon: 'skull', of: 100, count: (p) => p.stats.kills },
  { id: 'kills1000', name: 'The Sea Is Quieter', desc: 'Lay 1000 enemies to rest.', icon: 'skull', of: 1000, count: (p) => p.stats.kills },
  { id: 'parries50', name: 'Watch the Shoulders', desc: 'Parry 50 blows.', icon: 'steadyHands', of: 50, count: (p) => p.stats.parries },
  { id: 'parries250', name: 'Not the Sword', desc: 'Parry 250 blows.', icon: 'shockParry', of: 250, count: (p) => p.stats.parries },
  { id: 'quests5', name: 'Good Neighbour', desc: 'Finish 5 side quests on one voyage.', icon: 'scavenger', of: 5, count: quests },
  { id: 'questsAll', name: 'Everybody’s Friend', desc: 'Finish every side quest on one voyage.', icon: 'scavenger', of: Object.keys(QUESTS).length, count: quests },
  { id: 'notes', name: 'Well Read', desc: 'Find every page on one voyage.', icon: 'cloth', of: places.reduce((n, l) => n + l.notes.length, 0), count: (p) => p.notes.length },
  { id: 'lamps', name: 'Lamplighter', desc: 'Light every Tidelamp on one voyage.', icon: 'lamp', of: places.reduce((n, l) => n + l.lamps.length, 0), count: (p) => places.reduce((n, l) => n + l.lamps.filter((o) => p.lamps.includes(`${l.id}/${o.id}`)).length, 0) },
  { id: 'bestiary', name: 'Everyone Has a Name', desc: 'Fill every entry of the bestiary.', icon: 'skull', of: Object.keys(BESTIARY).length, count: (p) => Object.keys(BESTIARY).filter((id) => p.bestiary[id]).length },
  { id: 'level20', name: 'Salt in the Bones', desc: 'Reach level 20.', icon: 'momentum', of: 20, count: (p) => p.level },
  { id: 'level40', name: 'Older than the Tide', desc: 'Reach level 40.', icon: 'momentum', of: 40, count: (p) => p.level },
  { id: 'forge10', name: 'Nothing Left to Improve', desc: 'Forge a weapon to +10.', icon: 'ore', of: 10, count: (p) => Math.max(...p.weapons.map((w) => w.level)) },
  { id: 'weapons8', name: 'A Heavy Pack', desc: 'Own 8 different weapons.', icon: 'longsword', of: 8, count: (p) => new Set(p.weapons.map((w) => w.id)).size },
  { id: 'waves10', name: 'Hold the Sand', desc: 'Hold 10 waves in Brannagh’s pit.', icon: 'harpoon', of: 10, count: (p) => p.records[recordKey('survival', 0)] ?? 0 },
  { id: 'rush5', name: 'All Five, Please', desc: 'Beat five bosses in one rush.', icon: 'slackTide', of: 1, count: (p) => (p.records[recordKey('rush', TRIALS.rush.bosses.length)] ? 1 : 0) },
];
