import type { Step } from '../data/story';
import type { MenuKey } from '../input/input';
import { h } from './dom';
import type { Screens, Screen } from './screens';

export interface StoryHooks {
  black(on: boolean, time: number): Promise<void>;
  act(what: string): void | Promise<void>;
  script(id: string): Step[];
  label(): string;
}

/** Plays dialogue, narration and choices. Resolves with the last scene id played. */
export async function playScene(screens: Screens, id: string, hooks: StoryHooks): Promise<string> {
  const box = h('div.talkbox');
  const tell = h('div.tellbox');
  const screen: Screen = { el: h('div.screen.scene', tell, box), escape: false };
  let next: (() => void) | null = null;
  const go = (): void => {
    const n = next;
    next = null;
    n?.();
  };
  screen.key = (k: MenuKey): boolean => {
    if (!next) return !screen.el.querySelector('.btn');
    if (k === 'ok' || k === 'back') go();
    return true;
  };
  screen.el.addEventListener('click', () => go());
  const wait = (min: number): Promise<void> =>
    new Promise((resolve) => {
      const from = performance.now();
      const done = (): void => {
        // Ignores the press that ended the fight or opened the scene.
        if (performance.now() - from < min) next = done;
        else resolve();
      };
      next = done;
    });
  screens.push(screen);
  let steps = hooks.script(id);
  let last = id;
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    if (s.t === 'say') {
      tell.replaceChildren();
      box.replaceChildren(h('h3', s.who), h('p', s.text), h('div.more', h('kbd', hooks.label())));
      box.classList.add('on');
      await wait(260);
    } else if (s.t === 'tell') {
      box.classList.remove('on');
      tell.replaceChildren(h('p', s.text), h('div.more', h('kbd', hooks.label())));
      await wait(420);
    } else if (s.t === 'black') {
      box.classList.remove('on');
      tell.replaceChildren();
      await hooks.black(s.on, s.time ?? 0.6);
    } else if (s.t === 'do') {
      box.classList.remove('on');
      tell.replaceChildren();
      await hooks.act(s.what);
    } else {
      const picked = await new Promise<string>((resolve) => {
        box.replaceChildren(h('p', s.ask), h('div.choices', s.options.map((o) => h('button.btn.solid', { onclick: () => resolve(o.to) }, h('b', o.label), h('span', o.note)))));
        box.classList.add('on');
        screens.focusFirst();
      });
      last = picked;
      steps = hooks.script(picked);
      i = -1;
    }
  }
  screens.close(screen);
  return last;
}
