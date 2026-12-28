import type { Profile } from '../sim/profile';

// ------------------------------------------------------------------ teaching

/** `{action}` becomes the key or button for the device in use. */
export const TUTORIALS: Record<string, { title: string; text: string }> = {
  move: { title: 'Find your feet', text: 'Walk with {up} {left} {down} {right} or the left stick. You face the cursor, or wherever the right stick points.' },
  attack: { title: 'Your sword', text: '{light} strikes, and strikes chain into a combo. {heavy} is a heavy blow that breaks an enemy’s balance.' },
  dodge: { title: 'Dodge through it', text: 'A mark on the ground shows where a blow will land, and fills just before it does. {dodge} rolls straight through it. A last-moment dodge slows time.' },
  block: { title: 'Block and parry', text: 'Hold {block} to guard. Raise it just before a blow lands to parry, then strike with {light} for a counter. Red marks cannot be blocked: move.' },
  flask: { title: 'Lamp oil', text: '{potion} drinks from your flask and heals you. It refills when you rest at a Tidelamp.' },
  lamp: { title: 'Tidelamps', text: 'Light every lamp you pass with {interact}. Resting heals you, refills your flask and wakes the dead. If you fall, you return here.' },
  gear: { title: 'New gear', text: 'Open your pack with {inventory} to change weapons, armor and runes. {swap} switches between two weapons, even in the middle of a combo.' },
  skills: { title: 'A skill point', text: 'Open the skill trees with {skills}. Active skills go on {skill1}, {skill2} and {skill3}.' },
  shields: { title: 'Shield bearers', text: 'Ordinary cuts slide off a shield. Heavy blows wear it down, a parry opens it, and it does not cover the back.' },
  greatsword: { title: 'The greatsword', text: 'Hold {heavy} to charge a slam, and let go when the ring turns gold. A full slam shatters shields outright.' },
  twinblades: { title: 'Twin blades', text: 'Fast and light. Each cut of the {heavy} flurry opens wounds, and wounds bleed for a share of the enemy’s health.' },
};

// ------------------------------------------------------------------ objectives

export function objective(p: Profile, level: string): { title: string; text: string } {
  const has = (f: string): boolean => p.flags.includes(f);
  if (level === 'arena') return { title: 'Sparring Ground', text: 'Practice as long as you like. The lamp brings your opponents back.' };
  if (level === 'vael' && !has('ilvane')) return { title: 'The Drowned Choir', text: 'Ring the school bells to open the court, wake the sea garden, and let Queen Ilvane stop singing.' };
  if ((level === 'reach' || level === 'icehold') && !has('yrsa')) return { title: 'The White Harpooner', text: level === 'reach' ? 'Follow the rope through the snow to the mouth of the Icehold.' : 'Find the end of the rope, and make Yrsa let go of it.' };
  if (!has('captain')) {
    if (level === 'galleon') return { title: 'The Wrecked Galleon', text: 'Find the Drowned Captain and take the Tide Seal from him.' };
    if (!has('metWarden')) return { title: 'Washed ashore', text: level === 'village' ? 'Speak with the warden by the great brazier.' : 'Follow the shore north and look for shelter.' };
    return { title: 'The Tide Seal', text: 'The forest gate needs the Tide Seal. The Drowned Captain took it down with his galleon, at the east end of the shore.' };
  }
  if (!has('mother')) {
    if (level === 'hollow') return { title: 'Root Hollow', text: 'Wake the glowing pods, open the way down, and end the Mother of Thorns.' };
    if (level === 'forest') return { title: 'The Whisper Forest', text: 'The road to the lighthouse is choked with thorns. Their root is in the hollow, deep in the north of the wood.' };
    return { title: 'The Whisper Forest', text: 'The Tide Seal opens the north gate of Saltmere. The lighthouse road runs through the trees.' };
  }
  if (!has('keeper')) {
    if (level === 'stair') return { title: 'The Endless Stair', text: 'Climb. The Keeper is waiting at the lamp.' };
    if (level === 'lighthouse') return { title: 'The Dark Lighthouse', text: 'Cross the causeway and find the door of the tower.' };
    return { title: 'The Dark Lighthouse', text: 'The thorns are gone from the road past the Whisper Forest. Climb the tower and light the great lamp.' };
  }
  if (has('ending:light')) return { title: 'The lamp is lit', text: 'Your watch goes on. The isles are open to walk as you remember them.' };
  if (has('ending:dark')) return { title: 'The long dark is over', text: 'No one tends the lamp now. The isles are open to walk as you remember them.' };
  return { title: 'The great lamp', text: 'The Keeper has fallen. The lamp is waiting for an answer.' };
}

// ------------------------------------------------------------------ scenes

export type Step =
  | { t: 'say'; who: string; text: string }
  /** Words on a dark or dimmed screen. */
  | { t: 'tell'; text: string }
  | { t: 'black'; on: boolean; time?: number }
  | { t: 'choice'; ask: string; options: { label: string; note: string; to: string }[] }
  | { t: 'do'; what: string };

export const SCENES: Record<string, Step[]> = {
  intro: [
    { t: 'black', on: true, time: 0 },
    { t: 'tell', text: 'For three hundred years the great lighthouse kept the Sallow Isles. No ship was lost while it burned.' },
    { t: 'tell', text: 'One winter it went dark. Ash began to fall on the water, and the drowned began to walk.' },
    { t: 'tell', text: 'Swordsmen still sail out to relight it. Yours was the eleventh ship. The reef took it before dawn.' },
    { t: 'do', what: 'wake' },
    { t: 'black', on: false, time: 2 },
  ],
  warden: [
    { t: 'say', who: 'Warden Ruane', text: 'Another one off the reef. And on your feet, which is better than most.' },
    { t: 'say', who: 'Warden Ruane', text: 'You came for the lamp. They all do. The road there runs through the Whisper Forest, and the forest gate has been sealed since the drowned came up the beach.' },
    { t: 'say', who: 'Warden Ruane', text: 'Captain Merrow had the Tide Seal when his galleon went down. He still has it. He walks his own wreck, east along the shore.' },
    { t: 'say', who: 'Warden Ruane', text: 'Bring back the seal and I will open the gate. Orla can mend that sword, Pell sells things in bottles, and I can teach you to stay alive.' },
  ],
  wardenSeal: [
    { t: 'say', who: 'Warden Ruane', text: 'The Tide Seal. Merrow was a friend, once. Thank you for letting him stop.' },
    { t: 'say', who: 'Warden Ruane', text: 'The north gate is open. Something in the wood grew thorns across the lighthouse road the same winter the lamp died. Cut it out at the root.' },
    { t: 'say', who: 'Warden Ruane', text: 'A swordsman went that way before you. Halden Marr. The best I ever saw. He did reach the lamp, forty years ago. It burned again for a long time.' },
  ],
  wardenMother: [
    { t: 'say', who: 'Warden Ruane', text: 'The thorns are dying back. You can see the tower from the wall now. I had forgotten how tall it is.' },
    { t: 'say', who: 'Warden Ruane', text: 'I should have told you sooner. When Halden lit the lamp, he did not come down again. Nobody who lit it ever came down.' },
    { t: 'say', who: 'Warden Ruane', text: 'If you find him up there, and there is anything left to find, tell him Ruane kept the gate.' },
  ],
  causeway: [
    { t: 'say', who: 'A voice in the wind', text: 'Turn back. I am asking kindly, while I still can.' },
  ],
  keeperMeet: [
    { t: 'do', what: 'look:boss' },
    { t: 'say', who: 'The Keeper', text: 'Eleven ships. I counted every one from this window. I put out the light so that you would stop coming.' },
    { t: 'say', who: 'The Keeper', text: 'It does not burn oil, swordsman. Did they tell you that, down in Saltmere? It burns whoever tends it.' },
    { t: 'say', who: 'The Keeper', text: 'I had thirty years in me. There is a little left. Enough to throw you back into the sea.' },
  ],
  keeperFall: [
    { t: 'do', what: 'look:lens' },
    { t: 'say', who: 'Halden Marr', text: 'Good. That was good. I held my sword like that, once.' },
    { t: 'say', who: 'Halden Marr', text: 'The lamp will take you if you let it. It burns bright and it hurts no one but you. The ash stops, the drowned lie down, the ships come home.' },
    { t: 'say', who: 'Halden Marr', text: 'Or break the lens. I never had the courage. No light, ever again. But nobody else climbs this stair to be eaten.' },
    { t: 'say', who: 'Halden Marr', text: 'I am too tired to tell you which is right.' },
    {
      t: 'choice',
      ask: 'The great lamp is cold. The lens is cracked but whole.',
      options: [
        { label: 'Take his place', note: 'Step into the lamp and burn.', to: 'endLight' },
        { label: 'Break the lens', note: 'End the light and the watch with it.', to: 'endDark' },
      ],
    },
  ],
  // Coming back to the lens later, or after closing the game in the middle of the ending.
  lampChoice: [
    { t: 'do', what: 'look:lens' },
    { t: 'tell', text: 'The lens turns a little by itself, as if it has noticed you.' },
    {
      t: 'choice',
      ask: 'The great lamp is waiting for an answer.',
      options: [
        { label: 'Take his place', note: 'Step into the lamp and burn.', to: 'endLight' },
        { label: 'Break the lens', note: 'End the light and the watch with it.', to: 'endDark' },
        { label: 'Step back', note: 'Not yet.', to: 'lampLater' },
      ],
    },
  ],
  lampLater: [],
  endLight: [
    { t: 'do', what: 'light' },
    { t: 'tell', text: 'You step into the lamp. It is not like fire. It is like being remembered by everyone at once.' },
    { t: 'tell', text: 'Out on the water the ash stops falling. On the shore the drowned sit down in the surf, one by one, and do not get up.' },
    { t: 'tell', text: 'Ruane buries Halden Marr on the hill above Saltmere, facing the light. Ships come in that spring, and the spring after.' },
    { t: 'tell', text: 'You count them from the window. You are very good at counting. You try not to count the years.' },
    { t: 'black', on: true, time: 2.5 },
    { t: 'tell', text: 'Far below, one winter, a swordsman washes ashore and looks up at the light. It flickers.' },
    { t: 'do', what: 'credits:light' },
  ],
  endDark: [
    { t: 'do', what: 'dark' },
    { t: 'tell', text: 'The lens breaks the way ice breaks, all at once. Every keeper it ever burned goes out through the window like a flock of birds.' },
    { t: 'tell', text: 'The ash falls for one more night. In the morning there is only weather. The drowned lie down where they stood, because nothing is calling them.' },
    { t: 'tell', text: 'You carry Halden Marr down the whole stair on your back. He asks what the sky is doing. You tell him.' },
    { t: 'black', on: true, time: 2.5 },
    { t: 'tell', text: 'No great ship will ever find the Sallow Isles again. So Saltmere builds small ones, and learns the stars, and goes to meet the world itself.' },
    { t: 'do', what: 'credits:dark' },
  ],
};

export const ENDINGS = {
  light: { title: 'The Keeper’s Light', line: 'You took his place. The isles are safe for as long as you last.' },
  dark: { title: 'The Unlit Shore', line: 'You broke the lens. No one will be asked to burn again.' },
} as const;

/** Small talk after the story lines have been heard, picked by progress. */
export const TALK: Record<string, { name: string; role: string; lines: (p: Profile) => string }> = {
  smith: {
    name: 'Orla', role: 'Smith',
    lines: (p) => p.flags.includes('mother') ? 'Shade steel. It sings when I hit it. I do not like the tune, but it takes an edge.'
      : p.flags.includes('captain') ? 'Root silver from the forest will take that blade past anything I have made. Bring me some.'
      : 'Tide iron and a bit of crab shell. Ugly work, but it will hold an edge. What do you need?',
  },
  alchemist: {
    name: 'Pell', role: 'Alchemist',
    lines: (p) => p.flags.includes('mother') ? 'You smell of spores. That is a compliment. I am bottling the smell.'
      : p.flags.includes('captain') ? 'Thorn sap is poison, unless you boil it. Then it is a different poison. Take a Bitterroot with you.'
      : 'Drink the red one for courage. Drink the grey one if the courage goes badly.',
  },
  trainer: {
    name: 'Warden Ruane', role: 'Trainer',
    lines: (p) => p.flags.includes('keeper') ? 'I can see it from here. Whatever you chose, I can see it from here.'
      : p.flags.includes('mother') ? 'The tower is north, past the wood. I will keep the gate. It is what I do.'
      : p.flags.includes('captain') ? 'Halden taught me one thing. Watch the shoulders, not the sword.'
      : 'The wreck is east along the shore. Learn to parry before you meet Merrow.',
  },
  fisher: {
    name: 'Old Tobb', role: 'Fisherman',
    lines: (p) => p.flags.includes('ending:light') ? 'Boats at the jetty again. I had forgotten how they creak.'
      : p.flags.includes('ending:dark') ? 'I am teaching the little ones the stars. There were always so many. We never looked.'
      : p.flags.includes('captain') ? 'The nets came up clean today. First time in years.'
      : 'Nothing in the nets but buttons. Think about that, if you like. I try not to.',
  },
  child: {
    name: 'Wren', role: 'Village child',
    lines: (p) => p.flags.includes('mother') ? 'I drew you! You are the one with the sword. The other one is the tower.'
      : 'Ruane says the last swordsman could cut a raindrop in half. Can you?',
  },
  // ---------------------------------------------------------------- Gullrock
  hesk: {
    name: 'Hesk', role: 'Ferry',
    lines: (p) => p.flags.includes('ilvane') ? 'The water is so quiet now. I keep stopping the oars to listen to nothing. It is wonderful.'
      : p.flags.includes('yrsa') ? 'There was open water in the north today. Black and flat, all the way up. I had forgotten the color.'
      : p.flags.includes('mother') ? 'The northern mooring is clear. I will take you to the Reach. I will not wait there. I will come back, which is different.'
      : 'Saltmere, any time you like. North is no good yet. The mooring is all thorns, and they moved when I looked at them.',
  },
  ilka: {
    name: 'Ilka', role: 'Keeper of animals',
    lines: (p) => p.flags.includes('questDone:biscuit') ? 'Biscuit is eating for three. I have only seen two of them.'
      : 'Four thousand gulls, one dog, and a crab that thinks it is a gull. Nobody here is any trouble except the people.',
  },
  ketil: {
    name: 'Ketil', role: 'Old whaler',
    lines: (p) => p.flags.includes('yrsa') ? 'So she let go. Good. She was the best of us, and she had the worst luck. She caught something.'
      : p.flags.includes('mother') ? 'If you go north, keep your hands warm and do not listen to the rope.'
      : 'I hunted whales for thirty years. Then one looked at me. I have been fishing for herring ever since.',
  },
  brannagh: {
    name: 'Brannagh', role: 'Pit-master',
    lines: (p) => p.flags.includes('questDone:wager') ? 'The sand is raked and the gate is oiled. New rule: nobody stands in there who does not want to. So. Do you want to?'
      : 'You stand well. Weight on the front foot. I would have put money on you, back when I had some sense and some money.',
  },
  corvin: {
    name: 'Corvin Dace', role: 'Scholar',
    lines: (p) => p.flags.includes('ilvane') ? 'They have stopped. I came up here to ask them why they were singing, and I never thought to say thank you.'
      : p.flags.includes('yrsa') ? 'The ice is gone from the stair. One can hear them quite clearly now. They are a little flat.'
      : 'There is a city under us. Put your ear to the rock. No, the other ear. That one is full of ash.',
  },
};
