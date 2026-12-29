/** How many of a kind must be put to rest before the bestiary tells its weak spots. Bosses need only one. */
export const STUDY = 5;

/** What the bestiary says about each enemy, in the order they are met. */
export const BESTIARY: Record<string, { text: string }> = {
  crab: { text: 'It wears the reef on its back and thinks that makes it the reef. The claw opens wide just before it snaps.' },
  reefking: { text: 'He was a small crab in a large shipwreck. The shipwreck ran out of sailors, and he did not run out of hunger.' },
  sailor: { text: 'They still keep the watch. Nobody told them that the ship went down, and nobody has the heart to.' },
  harpooner: { text: 'The best eyes of the crew. The sea took everything else and left those. Get close, where a long throw is no use.' },
  bosun: { text: 'Carries a hatch cover for a shield, because it was the last thing he was told to hold. Go round it, or break it.' },
  wrecker: { text: 'He hung lanterns on the rocks and called ships in. The sea let him keep everything he took, and never let him leave.' },
  huntress: { text: 'She hunted the wood until it began to repeat her. She stopped speaking, and then she stopped going home.' },
  captain: { text: 'Merrow stayed on deck until the water reached his hat. He gives the same orders every night, and every night the crew obeys.' },
  wolf: { text: 'They hunt in circles and wait for your back. The whisper you hear is the others, telling each other where you are.' },
  archer: { text: 'Hunters who sat down to rest and never stood up. The wood stands up for them now, and draws the bow.' },
  thornling: { text: 'A seed with a temper. It burns well, and poison only makes it feel at home.' },
  brute: { text: 'An old tree that got tired of standing still. It is slow to lift its arms and very quick to drop them.' },
  mother: { text: 'She grew over the road to keep the light out, so that her children could sleep. She only ever wanted it quiet.' },
  shade: { text: 'What was left on the wall when the great lamp went out. It remembers how to hold a shield, but not what for.' },
  lancer: { text: 'Shadows grow long toward evening. This one learned to use it.' },
  wisp: { text: 'A spark that escaped from the lamp and has been lost ever since. Fire hardly hurts it. It is looking for somewhere to burn.' },
  sentinel: { text: 'The tower guard, still at the door. The lamp in its chest went dark with the big one, and it blames visitors.' },
  keeper: { text: 'Halden Marr, who lit the lamp and stayed. For forty years no ship was lost. He counted them all, and nobody counted him.' },
  rimecrab: { text: 'A reef crab that walked the wrong way and was too proud to turn round. The ice on it is thicker than the shell.' },
  whaleman: { text: 'Forty crews followed one rope into the snow. They keep both hands ready, in case somebody asks them to pull.' },
  icehound: { text: 'Sled dogs. They were told to run and nobody told them to stop. They still come when you whistle, which is a problem.' },
  wight: { text: 'Whoever stood first in the wind, so the others would be warmer. It is still the biggest, and still in front.' },
  yrsa: { text: 'She caught the song of a drowned city on a line and would not let go. The people below had asked her not to.' },
  acolyte: { text: 'Every one of them knows the song by heart. They have noticed that they do not need to breathe, and agreed not to mention it.' },
  choirguard: { text: 'Told to keep the doors shut until the song is over. The song is not over.' },
  jelly: { text: 'They came for the lamplight and stayed for the music. Lightning passes through them and does not seem to notice.' },
  templar: { text: 'He carried the great bell out of the flood on his back. Nobody has dared to tell him that he may put it down.' },
  ilvane: { text: 'The queen promised that nobody in Vael would die afraid. She has kept that promise for longer than Vael stood.' },
};
