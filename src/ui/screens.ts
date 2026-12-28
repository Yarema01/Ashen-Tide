import type { MenuKey } from '../input/input';

export interface Screen {
  el: HTMLElement;
  /** Return true when the key was handled. */
  key?(k: MenuKey): boolean;
  /** Called once when the screen leaves the stack. */
  closed?(): void;
  /** False when back must not close it, for example the title. */
  escape?: boolean;
  /** Called when the input device changes or a covering screen closes. */
  refresh?(): void;
}

/** Stack of menus with keyboard and gamepad focus. Anything with class `btn` can take focus. */
export class Screens {
  private readonly stack: Screen[] = [];
  onChange: () => void = () => {};
  sound: (name: string) => void = () => {};

  constructor(private readonly host: HTMLElement) {
    host.addEventListener('mouseover', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('.btn');
      if (b && !b.hasAttribute('disabled') && this.top?.el.contains(b)) this.focus(b, false);
    });
    host.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('.btn');
      if (b && !b.hasAttribute('disabled')) this.sound(b.dataset.sound ?? 'uiOk');
    }, true);
  }

  get top(): Screen | undefined {
    return this.stack[this.stack.length - 1];
  }

  get open(): boolean {
    return this.stack.length > 0;
  }

  push(s: Screen): void {
    this.top?.el.classList.add('under');
    this.stack.push(s);
    this.host.append(s.el);
    this.focusFirst();
    this.sound('uiOpen');
    this.onChange();
  }

  pop(): void {
    const s = this.stack.pop();
    if (!s) return;
    s.el.remove();
    s.closed?.();
    this.top?.el.classList.remove('under');
    this.top?.refresh?.();
    this.sound('uiBack');
    this.onChange();
  }

  /** Closes one given screen if it is on top. */
  close(s: Screen): void {
    if (this.top === s) this.pop();
  }

  clear(): void {
    while (this.stack.length) {
      const s = this.stack.pop()!;
      s.el.remove();
      s.closed?.();
    }
    this.onChange();
  }

  /** Swaps every open screen for the given ones, without a sound and without a moment with none open. */
  replace(list: Screen[]): void {
    for (const s of this.stack) {
      s.el.remove();
      s.closed?.();
    }
    this.stack.length = 0;
    this.stack.push(...list);
    list.forEach((s, i) => {
      s.el.classList.toggle('under', i < list.length - 1);
      this.host.append(s.el);
    });
    this.focusFirst();
    this.onChange();
  }

  focused(): HTMLElement | null {
    return this.top?.el.querySelector<HTMLElement>('.btn.focus') ?? null;
  }

  focus(b: HTMLElement | null | undefined, sound = true): void {
    if (!b || b.classList.contains('focus')) return;
    this.top?.el.querySelectorAll('.btn.focus').forEach((x) => x.classList.remove('focus'));
    b.classList.add('focus');
    b.scrollIntoView({ block: 'nearest' });
    if (sound) this.sound('uiMove');
    b.dispatchEvent(new CustomEvent('hover', { bubbles: true }));
  }

  focusFirst(): void {
    const el = this.top?.el;
    if (!el || el.querySelector('.btn.focus')) return;
    this.focus(el.querySelector<HTMLElement>('.btn[data-first]:not([disabled])') ?? el.querySelector<HTMLElement>('.btn:not([disabled])'), false);
  }

  handle(k: MenuKey): void {
    const s = this.top;
    if (!s) return;
    if (s.key?.(k)) return;
    if (k === 'back') {
      if (s.escape !== false) this.pop();
      return;
    }
    const cur = this.focused();
    if (k === 'ok') {
      cur?.click();
      return;
    }
    if (k === 'up' || k === 'down' || k === 'left' || k === 'right') this.move(k, cur);
  }

  /** Moves focus to the nearest control in a direction. */
  private move(k: 'up' | 'down' | 'left' | 'right', cur: HTMLElement | null): void {
    const list = [...this.top!.el.querySelectorAll<HTMLElement>('.btn:not([disabled])')].filter((b) => b.offsetParent !== null);
    if (!cur || !cur.isConnected) {
      this.focus(list[0]);
      return;
    }
    if (cur instanceof HTMLInputElement && cur.type === 'range' && (k === 'left' || k === 'right')) {
      cur.value = String(Number(cur.value) + (k === 'left' ? -1 : 1) * Number(cur.step || 1));
      cur.dispatchEvent(new Event('input'));
      return;
    }
    const a = cur.getBoundingClientRect();
    const ax = (a.left + a.right) / 2;
    const ay = (a.top + a.bottom) / 2;
    let best: HTMLElement | null = null;
    let bestScore = Infinity;
    for (const b of list) {
      if (b === cur) continue;
      const r = b.getBoundingClientRect();
      const dx = (r.left + r.right) / 2 - ax;
      const dy = (r.top + r.bottom) / 2 - ay;
      const along = k === 'up' ? -dy : k === 'down' ? dy : k === 'left' ? -dx : dx;
      if (along < 4) continue;
      const vertical = k === 'up' || k === 'down';
      const overlap = vertical ? Math.max(0, Math.max(r.left - a.right, a.left - r.right)) : Math.max(0, Math.max(r.top - a.bottom, a.top - r.bottom));
      const score = along + overlap * 4 + Math.abs(vertical ? dx : dy) * 0.4;
      if (score < bestScore) {
        bestScore = score;
        best = b;
      }
    }
    this.focus(best);
  }
}
