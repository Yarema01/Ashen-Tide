import type { Loot } from './types';
import type { Step } from './story';

export type QuestGoal =
  /** Lay enemies of one kind to rest, anywhere. */
  | { t: 'slay'; enemy: string; n: number }
  /** Defeat the enemies placed in a level for this quest alone. */
  | { t: 'hunt'; n: number }
  /** Pick up the things placed in levels for this quest. The ids are keys. */
  | { t: 'find'; keys: string[] }
  /** Hand over materials. */
  | { t: 'bring'; mat: string; n: number };

export interface QuestDef {
  id: string;
  title: string;
  /** Who gives it and takes it back. */
  npc: string;
  who: string;
  /** Story flags and finished quests that must come first. */
  requires: string[];
  goal: QuestGoal;
  /** Shown while it is being done, and once it can be handed in. */
  task: string;
  back: string;
  offer: string[];
  yes: string;
  /** Said when the player talks to them too early. */
  waiting: string;
  end: string[];
  reward: Loot[];
  xp: number;
}

const LIST: QuestDef[] = [
  {
    id: 'tin', title: 'The Tin Swordsman', npc: 'child', who: 'Wren', requires: [],
    goal: { t: 'find', keys: ['tinSwordsman'] },
    task: 'Find Wren’s tin swordsman on the high ledge at the north of Driftwood Shore.', back: 'Take the tin swordsman back to Wren in Saltmere.',
    offer: ['I had a tin swordsman. He guards the beach from the high ledge, up north, where you can see all the wrecks.', 'I left him there when the drowned came. He is not scared. But I think he would like to come home.'],
    yes: 'He has a red hat. If he salutes, salute back.', waiting: 'He is up on the ledge, north on the shore. He has a red hat.',
    end: ['You found him! He has a new dent. Did he fight them? He fought them.', 'You can have my treasure. It is mostly money.'],
    reward: [{ t: 'gold', n: 45 }, { t: 'item', id: 'galewater', n: 1 }], xp: 60,
  },
  {
    id: 'buttons', title: 'Nothing but Buttons', npc: 'fisher', who: 'Old Tobb', requires: ['metWarden'],
    goal: { t: 'slay', enemy: 'sailor', n: 8 },
    task: 'Lay drowned sailors to rest along the shore and in the galleon.', back: 'Tell Old Tobb at the jetty that his crew is resting.',
    offer: ['Those buttons in my nets. Brass, with an anchor on. I sewed half of them on myself. I was their tailor before I was anything.', 'They are still walking about out there in coats I made. Eight of them, by the buttons. Put them down gently, would you?'],
    yes: 'Gently as you can, I mean. I have seen them swing.', waiting: 'Eight coats, eight men. I still have the thread.',
    end: ['The nets were empty this morning. No buttons. I sat down on the jetty and I could not get up for a while.', 'Here. Good sailcloth, and what I had put by. A tailor pays his debts.'],
    reward: [{ t: 'gold', n: 90 }, { t: 'mat', id: 'sailcloth', n: 4 }, { t: 'mat', id: 'tideiron', n: 3 }], xp: 140,
  },
  {
    id: 'crown', title: 'King of the Crabs', npc: 'child', who: 'Wren', requires: ['questDone:tin'],
    goal: { t: 'slay', enemy: 'reefking', n: 1 },
    task: 'Defeat Old Barnacle on the southern spit of Driftwood Shore.', back: 'Tell Wren in Saltmere that the king has fallen.',
    offer: ['The tin swordsman told me something. There is a king on the beach. A crab king, as big as a boat, and he eats boats.', 'Somebody should tell him he is not the king. Somebody with a sword.'],
    yes: 'Bow first. Then hit him.', waiting: 'He lives on the long spit, in the south. Kings always live at the end of things.',
    end: ['Is he really gone? Was he very big? Bigger than Pell’s house?', 'Then you are the king now. I made you a crown but the dog ate it. You can have these instead.'],
    reward: [{ t: 'item', id: 'fury', n: 2 }, { t: 'mat', id: 'chitin', n: 5 }, { t: 'gold', n: 60 }], xp: 160,
  },
  {
    id: 'handle', title: 'A Better Handle', npc: 'smith', who: 'Orla', requires: ['sealGiven'],
    goal: { t: 'bring', mat: 'thornwood', n: 5 },
    task: 'Bring Orla five pieces of thornwood. Thornlings and brutes in the Whisper Forest carry it.', back: 'Take the thornwood to Orla in Saltmere.',
    offer: ['You are going into the wood. Good. Look at this hammer. The head was my mother’s, and the handle is a chair leg.', 'Thornwood does not split. Five pieces, straight as you can find. I will make it worth the scratches.'],
    yes: 'Straight ones. If it bites, it is fresh.', waiting: 'Five pieces of thornwood. I am still hitting iron with a chair.',
    end: ['Listen to that. Hear how it rings? That is what she sounded like, when I was small. The whole harbor knew the hour by it.', 'Root silver. I was saving it for something that mattered.'],
    reward: [{ t: 'mat', id: 'rootsilver', n: 6 }, { t: 'gold', n: 120 }], xp: 420,
  },
  {
    id: 'caps', title: 'Pell’s Bad Idea', npc: 'alchemist', who: 'Pell', requires: ['sealGiven'],
    goal: { t: 'find', keys: ['moonCapPond', 'moonCapHall', 'moonCapMouth'] },
    task: 'Pick three moon caps in the Whisper Forest: by the pond, in the brute’s hall, and at the mouth of the hollow.', back: 'Take the moon caps to Pell in Saltmere.',
    offer: ['Moon caps! They glow, they grow where something large has been sleeping, and nobody has ever boiled one. Nobody who wrote it down.', 'There will be one by the pond, one in the old brute’s hall, and one where the wood breathes. Bring me all three and do not lick them.'],
    yes: 'I said it as a joke, but really. Do not lick them.', waiting: 'The pond, the hall, the mouth of the hollow. Three caps. Your tongue is a normal color, good.',
    end: ['Beautiful. Hold this. Now let go of it. Now step back.', 'It only burned blue for a moment! That is a rune, if you ask the right way. Take it before it changes its mind.'],
    reward: [{ t: 'rune', id: 'frost2' }, { t: 'item', id: 'bitterroot', n: 2 }], xp: 460,
  },
  {
    id: 'hunters', title: 'They Only Sat Down', npc: 'trainer', who: 'Warden Ruane', requires: ['sealGiven'],
    goal: { t: 'hunt', n: 3 },
    task: 'Release Bram and the Tully sisters. They sit under the big oak in the north-east of the Whisper Forest.', back: 'Tell Warden Ruane that the hunters are free.',
    offer: ['Three of my people went into the wood the autumn before last. Bram, and the Tully sisters. They only sat down to rest.', 'The wood got into them. They are still under the big oak in the north-east, and they still shoot straight. I taught them to.', 'I cannot leave the gate. I have been telling myself that for a year.'],
    yes: 'Mind your left. Ansa Tully always aimed for the left.', waiting: 'The big oak, in the north-east of the wood. All three of them. Please.',
    end: ['All three. Thank you. I will tell their mother they were together. That part is true.', 'This was Bram’s. He never did learn to use it.'],
    reward: [{ t: 'rune', id: 'lightning2' }, { t: 'gold', n: 150 }], xp: 620,
  },
  {
    id: 'pipe', title: 'The Long Way Home', npc: 'fisher', who: 'Old Tobb', requires: ['questDone:buttons', 'mother'],
    goal: { t: 'find', keys: ['tobbPipe'] },
    task: 'Look for a trace of Tobb’s brother at the Broken Quay, below the Dark Lighthouse.', back: 'Take the pipe to Old Tobb in Saltmere.',
    offer: ['My brother Anders rowed oil out to the lighthouse. Every week for nineteen years. The night it went dark he took the boat out anyway.', 'They say the quay is broken. If there is a boat there, a small one, look in it for me. I am not asking you to find him. Only to look.'],
    yes: 'He would have tied it with a double hitch. He always did.', waiting: 'The quay below the tower. A small boat, a double hitch.',
    end: ['That is his pipe. He bit the stem, see. Drove our mother mad.', 'So he got there. He tied her up properly and he went to see what was wrong with the light. That is Anders. That is all I wanted to know.'],
    reward: [{ t: 'mat', id: 'ashsteel', n: 4 }, { t: 'gold', n: 180 }], xp: 1100,
  },
  {
    id: 'names', title: 'Room for a Name', npc: 'trainer', who: 'Warden Ruane', requires: ['motherTold', 'questDone:hunters'],
    goal: { t: 'find', keys: ['medalGate', 'medalChapel', 'medalGraves'] },
    task: 'Find three keepers’ medals below the Dark Lighthouse: in the ruined gatehouse, the drowned chapel and among the graves.', back: 'Take the medals to Warden Ruane in Saltmere.',
    offer: ['The keepers each wore a medal. Names on the front, years on the back. Some of them never got a stone.', 'Three are missing from the harbor wall. Look in the gatehouse, the chapel, and among the graves. If we are going to ask people to burn, we can at least spell them right.'],
    yes: 'And watch the graves. Something large has been standing there since the light went out.', waiting: 'The gatehouse, the chapel, the graves. Three medals. Three names.',
    end: ['Ivo Tarn. Margit Soll. And the younger Bray, two years. He was sixteen when he went up.', 'I will cut them in tonight. Nobody on that wall will be only a number. Take this. It came down from the tower long ago, and it is no use to a gate.'],
    reward: [{ t: 'rune', id: 'poison3' }, { t: 'mat', id: 'lampglass', n: 5 }], xp: 1500,
  },
  // ---------------------------------------------------------------- Gullrock
  {
    id: 'sail', title: 'More Patch than Sail', npc: 'hesk', who: 'Hesk', requires: ['captain'],
    goal: { t: 'bring', mat: 'sailcloth', n: 8 },
    task: 'Bring Hesk eight pieces of drowned sailcloth. The sailors on Driftwood Shore and in the galleon still wear it.', back: 'Take the sailcloth to Hesk on Gullrock.',
    offer: ['See my sail? Look again. That is four shirts, a tablecloth and my good winter curtain.', 'The drowned wear proper sailcloth. It never dries, but it never tears either. Eight pieces, and she will pull like a horse.'],
    yes: 'Wring it out first. I have enough sea in this boat.', waiting: 'Eight pieces. Until then we sail on a curtain.',
    end: ['Oh, that is heavy. That is lovely. Listen to it snap.', 'I counted what you would have paid me in fares, if I had ever asked. Take it back. You have earned the crossing.'],
    reward: [{ t: 'gold', n: 160 }, { t: 'item', id: 'galewater', n: 2 }], xp: 440,
  },
  {
    id: 'biscuit', title: 'Four Thousand and One', npc: 'ilka', who: 'Ilka', requires: ['sealGiven'],
    goal: { t: 'find', keys: ['biscuit'] },
    task: 'Find Biscuit, a young gull with a hurt wing, in the hunters’ camp in the west of the Whisper Forest.', back: 'Take Biscuit home to Ilka on Gullrock.',
    offer: ['Four thousand gulls on this rock, and I can tell you which one is missing. Biscuit. Small, rude, one grey toe.', 'He follows anyone who eats. The hunters used to camp in the west of the Whisper Forest, and hunters always eat. I think he went there, and I think he could not fly back.'],
    yes: 'Do not chase him. Look as if you have a sandwich.', waiting: 'The old hunters’ camp, in the west of the wood. One grey toe. He will shout at you. That is how you know he is well.',
    end: ['There you are, you terrible animal. Hold still. It is only a sprain. He says you walk too loudly.', 'I will bind the wing and feed him up. After that I do not think he will stay with me. He keeps looking at you.'],
    reward: [{ t: 'item', id: 'sharpeye', n: 2 }, { t: 'gold', n: 110 }], xp: 480,
  },
  {
    id: 'brother', title: 'Keep the Dog', npc: 'ketil', who: 'Ketil', requires: ['mother'],
    goal: { t: 'find', keys: ['aslakKnife'] },
    task: 'Look for a trace of Ketil’s brother Aslak at the ship trapped in the ice, in the west of the White Reach.', back: 'Take the knife to Ketil on Gullrock.',
    offer: ['Forty crews went north with Yrsa. I was on the last ship, and I got off at this rock. I said the whales had stopped singing and something else had started.', 'My brother Aslak called me an old woman and sailed without me. The ice has the ship now, in the west of the Reach. If there is anything of his there, I would like to hold it.'],
    yes: 'He was a tall man with a small temper. You would have liked him. Everyone did.', waiting: 'The ship in the ice, in the west of the Reach. Anything of his. A button would do.',
    end: ['His knife. And he has cut something in the handle. Give me a moment, my eyes are bad.', '“Keep the dog.” That is all. Eleven years, and he writes to me about the dog. Well. I kept the dog, Aslak. I kept the dog.'],
    reward: [{ t: 'mat', id: 'rimeiron', n: 4 }, { t: 'mat', id: 'whalebone', n: 4 }, { t: 'gold', n: 140 }], xp: 1300,
  },
  {
    id: 'hounds', title: 'Good Dogs, All of Them', npc: 'ketil', who: 'Ketil', requires: ['questDone:brother'],
    goal: { t: 'slay', enemy: 'icehound', n: 8 },
    task: 'Lay eight ice hounds to rest in the White Reach and the Icehold.', back: 'Tell Ketil on Gullrock that the sled dogs are resting.',
    offer: ['Those white hounds in the Reach. You have met them, I can see it on your coat. They were our sled dogs. I named half of them.', 'They are still running because nobody has told them to stop. Eight to a sled. Would you let one team lie down?'],
    yes: 'The word is “hush”. Say it after. They will know it.', waiting: 'Eight to a sled. Say “hush” to them after.',
    end: ['My one lifted her head this morning and listened north for a long time. Then she put it down again and slept. First time in years.', 'Her name is Herring. She was born the winter I came home. She sits on the path when you sail, and I am too old to throw a stick as far as she wants.'],
    reward: [{ t: 'rune', id: 'frost3' }, { t: 'mat', id: 'whalebone', n: 5 }], xp: 1500,
  },
  {
    id: 'wager', title: 'A Bad Wager', npc: 'brannagh', who: 'Brannagh', requires: ['mother'],
    goal: { t: 'hunt', n: 3 },
    task: 'Release Brannagh’s three fighters. They stand on the path between the trapped ship and the ice field, in the west of the White Reach.', back: 'Tell Brannagh on Gullrock that the wager is settled.',
    offer: ['I ran the best fighting pit in the isles. Clean sand, fair purses, everybody walked home. Then I bet my three champions that they could not cross the Reach in shirtsleeves.', 'They got as far as the path past the trapped ship. People have seen them there. Standing. Still in their shirts.', 'I say a wager is a wager. But I have not opened the pit since.'],
    yes: 'Big Osk swings wide. The other two swing when he does. It won them a lot of money.', waiting: 'The path between the trapped ship and the ice field. Three of them. Watch for Osk.',
    end: ['All three? Then they stood until somebody beat them. That is what I taught them to do. Stupid, stupid thing to teach.', 'The purse was theirs. They have no use for it, and I cannot look at it. A winner should take it.'],
    reward: [{ t: 'gold', n: 320 }, { t: 'rune', id: 'fire3' }, { t: 'item', id: 'fury', n: 2 }], xp: 1700,
  },
  {
    id: 'songs', title: 'The Long Song', npc: 'corvin', who: 'Corvin Dace', requires: ['yrsa'],
    goal: { t: 'find', keys: ['songSchool', 'songGarden', 'songArmoury'] },
    task: 'Find three song tablets in Vael: in the choir school, in the sea garden and in the palace armoury.', back: 'Take the tablets to Corvin Dace on Gullrock.',
    offer: ['The stair is open! Nineteen years I have sat beside this hole. I wrote four books about what is at the bottom of it, and I have just found out that I am afraid of stairs.', 'Vael wrote its songs on tablets. The one they are singing now has three verses. A school would have the first, a garden the second. The third, I am sorry to say, will be with the guard.'],
    yes: 'Copy nothing, hum nothing. If you find yourself humming, please leave.', waiting: 'The school, the garden, the armoury. Three verses. You are not humming, are you?',
    end: ['Let me see. “Hold the note, and the water will wait.” Oh. It is not a hymn. It is a lullaby. They were singing the children to sleep.', 'All four of my books are wrong. I have not been so happy in years. Please, take these. I bought them from a gull.'],
    reward: [{ t: 'mat', id: 'blackpearl', n: 5 }, { t: 'rune', id: 'lightning3' }, { t: 'gold', n: 200 }], xp: 2100,
  },
];

export const QUESTS: Record<string, QuestDef> = Object.fromEntries(LIST.map((q) => [q.id, q]));

/** Conversations made from the quests, in the same form as the story scenes. */
export const QUEST_SCENES: Record<string, Step[]> = { 'quest:no': [] };
for (const q of LIST) {
  const say = (text: string): Step => ({ t: 'say', who: q.who, text });
  QUEST_SCENES[`quest:${q.id}:offer`] = [
    ...q.offer.map(say),
    { t: 'choice', ask: q.task, options: [{ label: 'I will do it', note: 'It goes into your journal.', to: `quest:${q.id}:yes` }, { label: 'Not now', note: 'You can come back.', to: 'quest:no' }] },
  ];
  QUEST_SCENES[`quest:${q.id}:yes`] = [say(q.yes)];
  QUEST_SCENES[`quest:${q.id}:end`] = q.end.map(say);
}
