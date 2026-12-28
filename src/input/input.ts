import { CAMERA_YAW } from '../render/camera';
import { idleInput, type PlayerInput } from '../sim/input';

export type Action =
  | 'up' | 'down' | 'left' | 'right' | 'light' | 'heavy' | 'block' | 'dodge' | 'skill1' | 'skill2' | 'skill3'
  | 'interact' | 'potion' | 'tonic' | 'swap' | 'lock' | 'inventory' | 'skills' | 'map' | 'pause' | 'debug';

export type Bindings = Record<Action, string[]>;

export const DEFAULT_BINDINGS: Bindings = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  light: ['Mouse0'],
  heavy: ['Mouse2'],
  block: ['ShiftLeft'],
  dodge: ['Space'],
  skill1: ['KeyQ'],
  skill2: ['KeyE'],
  skill3: ['KeyR'],
  interact: ['KeyF'],
  potion: ['Digit1'],
  tonic: ['Digit2'],
  swap: ['KeyX', 'Wheel'],
  lock: ['KeyC', 'Mouse1'],
  inventory: ['KeyI', 'Tab'],
  skills: ['KeyK'],
  map: ['KeyM'],
  pause: ['Escape'],
  debug: ['F1', 'Backquote'],
};

export type PadBindings = Partial<Record<Action, number>>;

/** Standard gamepad layout: which button does what, by button number. */
export const DEFAULT_PAD: PadBindings = {
  dodge: 0, interact: 1, light: 2, heavy: 3, block: 4, skill1: 5, skill3: 6, skill2: 7, inventory: 8, pause: 9,
  potion: 12, tonic: 13, swap: 15, map: 14, lock: 11,
};
const PAD_NAMES: Record<number, string> = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'View', 9: 'Menu', 10: 'L3', 11: 'R3', 12: 'D-Up', 13: 'D-Down', 14: 'D-Left', 15: 'D-Right' };

export const padName = (i: number | undefined): string => (i === undefined ? '' : PAD_NAMES[i] ?? `B${i}`);

export type MenuKey = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'tabL' | 'tabR';

const KEY_NAMES: Record<string, string> = {
  Mouse0: 'LMB', Mouse1: 'MMB', Mouse2: 'RMB', ShiftLeft: 'Shift', ShiftRight: 'R Shift', ControlLeft: 'Ctrl', Space: 'Space', Escape: 'Esc',
  ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Backquote: '`', Wheel: 'Wheel', AltLeft: 'Alt', Enter: 'Enter',
};

export function keyName(code: string): string {
  return KEY_NAMES[code] ?? code.replace(/^Key|^Digit/, '');
}

/** Reads keyboard, mouse and gamepad, and turns them into sim input and menu events. */
export class Input {
  bindings: Bindings;
  padBindings: PadBindings = { ...DEFAULT_PAD };
  /** Block stays up after one press until the next one. */
  blockToggle = false;
  /** True while the sim has a locked target: the right stick then picks targets and does not aim. */
  locked = false;
  /** 0..1, how strongly the gamepad shakes. */
  rumble = 1;
  device: 'kbm' | 'pad' = 'kbm';
  /** Cursor in normalised device coordinates. */
  mouse = { x: 0, y: 0 };
  onAction: (a: Action) => void = () => {};
  onMenu: (k: MenuKey) => void = () => {};
  onDevice: (d: 'kbm' | 'pad') => void = () => {};
  /** While true, presses go to menus and not to the player. */
  menu = true;
  /** Receives the next raw key, for rebinding. */
  capture: ((code: string) => void) | null = null;
  /** Receives the next gamepad button, for rebinding. */
  capturePad: ((button: number) => void) | null = null;
  private guard = false;
  private flicked = false;
  private flick = 0;
  private shaking = 0;
  private actuator: GamepadHapticActuator | null = null;
  private readonly held = new Set<string>();
  private readonly pressed = new Set<Action>();
  private padHeld = new Set<number>();
  private pad = { lx: 0, ly: 0, rx: 0, ry: 0 };
  private stickDir = '';
  private stickT = 0;
  private lastAim = 0;

  constructor(canvas: HTMLElement, bindings: Bindings) {
    this.bindings = bindings;
    window.addEventListener('keydown', (e) => {
      if (e.repeat) {
        if (this.menu) this.menuKey(e.code);
        return;
      }
      if ((e.target as HTMLElement)?.tagName === 'INPUT' && (e.target as HTMLInputElement).type === 'text') return;
      if (['Tab', 'F1', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      this.down(e.code);
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => { this.held.clear(); this.guard = false; });
    window.addEventListener('mousemove', (e) => {
      this.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouse.y = 1 - (e.clientY / window.innerHeight) * 2;
      if (Math.abs(e.movementX) + Math.abs(e.movementY) > 3) this.use('kbm');
    });
    window.addEventListener('mousedown', (e) => {
      if (e.button === 1) e.preventDefault();
      if (this.menu && !this.capture) {
        this.use('kbm');
        return;
      }
      this.down(`Mouse${e.button}`);
    });
    window.addEventListener('mouseup', (e) => this.held.delete(`Mouse${e.button}`));
    window.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('wheel', () => {
      if (!this.menu) this.fire('Wheel');
    }, { passive: true });
  }

  private use(d: 'kbm' | 'pad'): void {
    if (this.device === d) return;
    this.device = d;
    document.body.classList.toggle('pad', d === 'pad');
    this.onDevice(d);
  }

  private down(code: string): void {
    this.use('kbm');
    if (this.capture) {
      const c = this.capture;
      this.capture = null;
      c(code);
      return;
    }
    this.held.add(code);
    if (this.menu) this.menuKey(code);
    this.fire(code);
  }

  private fire(code: string): void {
    for (const [a, codes] of Object.entries(this.bindings) as [Action, string[]][]) if (codes.includes(code)) this.press(a);
  }

  private press(a: Action): void {
    if (['pause', 'inventory', 'skills', 'map', 'debug'].includes(a)) this.onAction(a);
    else if (!this.menu) {
      this.pressed.add(a);
      if (a === 'block' && this.blockToggle) this.guard = !this.guard;
    }
  }

  private menuKey(code: string): void {
    const map: Record<string, MenuKey> = {
      ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
      Enter: 'ok', Space: 'ok', KeyF: 'ok', KeyQ: 'tabL', KeyE: 'tabR', Backspace: 'back',
    };
    const k = map[code];
    if (k) this.onMenu(k);
  }

  private holding(a: Action): boolean {
    const i = this.padBindings[a];
    return this.bindings[a].some((c) => this.held.has(c)) || (i !== undefined && this.padHeld.has(i));
  }

  /** Polls the gamepad. Call once per frame. */
  poll(dt: number): void {
    const pads = navigator.getGamepads?.() ?? [];
    const gp = pads.find((p) => p && p.connected && p.mapping === 'standard') ?? pads.find((p) => p?.connected);
    if (!gp) {
      this.padHeld.clear();
      this.pad = { lx: 0, ly: 0, rx: 0, ry: 0 };
      this.actuator = null;
      return;
    }
    const dead = (x: number, y: number): [number, number] => {
      const l = Math.hypot(x, y);
      if (l < 0.18) return [0, 0];
      const k = Math.min(1, (l - 0.18) / 0.74) / l;
      return [x * k, y * k];
    };
    const [lx, ly] = dead(gp.axes[0] ?? 0, gp.axes[1] ?? 0);
    const [rx, ry] = dead(gp.axes[2] ?? 0, gp.axes[3] ?? 0);
    this.pad = { lx, ly, rx, ry };
    this.actuator = gp.vibrationActuator ?? null;
    this.shaking = Math.max(0, this.shaking - dt * 4);
    const push = Math.hypot(rx, ry);
    if (push > 0.7 && !this.flicked) {
      this.flicked = true;
      this.flick = Math.abs(rx) > 0.3 ? Math.sign(rx) : -Math.sign(ry);
    } else if (push < 0.35) this.flicked = false;
    if (Math.hypot(lx, ly) + Math.hypot(rx, ry) > 0.3) this.use('pad');
    const now = new Set<number>();
    gp.buttons.forEach((b, i) => {
      if (b.pressed || b.value > 0.45) now.add(i);
    });
    for (const i of now) {
      if (this.padHeld.has(i)) continue;
      this.use('pad');
      if (this.capturePad) {
        const c = this.capturePad;
        this.capturePad = null;
        c(i);
        continue;
      }
      if (this.menu) {
        const m: Record<number, MenuKey> = { 0: 'ok', 1: 'back', 4: 'tabL', 5: 'tabR', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
        if (m[i]) this.onMenu(m[i]);
        if (i === 9) this.onAction('pause');
        if (i === 8) this.onAction('inventory');
      } else for (const [a, b] of Object.entries(this.padBindings) as [Action, number][]) if (b === i) this.press(a);
    }
    this.padHeld = now;
    if (this.menu) {
      const dir = Math.abs(lx) > Math.abs(ly) ? (lx > 0.5 ? 'right' : lx < -0.5 ? 'left' : '') : ly > 0.5 ? 'down' : ly < -0.5 ? 'up' : '';
      this.stickT -= dt;
      if (dir && (dir !== this.stickDir || this.stickT <= 0)) {
        this.onMenu(dir as MenuKey);
        this.stickT = dir === this.stickDir ? 0.12 : 0.36;
      }
      this.stickDir = dir;
    }
  }

  /** Converts a screen direction (right, up) to the world plane under the fixed camera. */
  static toWorld(right: number, up: number): { x: number; z: number } {
    const c = Math.cos(CAMERA_YAW);
    const s = Math.sin(CAMERA_YAW);
    return { x: right * c - up * s, z: -right * s - up * c };
  }

  /** Input for the next sim step. Presses stay pending until `consume`. */
  read(hero: { x: number; z: number }, cursor: { x: number; z: number }): PlayerInput {
    const inp = idleInput();
    if (this.menu) return inp;
    let r = (this.holding('right') ? 1 : 0) - (this.holding('left') ? 1 : 0);
    let u = (this.holding('up') ? 1 : 0) - (this.holding('down') ? 1 : 0);
    const l = Math.hypot(r, u);
    if (l > 1) {
      r /= l;
      u /= l;
    }
    if (l === 0) {
      r = this.pad.lx;
      u = -this.pad.ly;
    }
    const m = Input.toWorld(r, u);
    inp.mx = m.x;
    inp.mz = m.z;
    if (this.device === 'kbm') {
      inp.aim = Math.atan2(cursor.x - hero.x, cursor.z - hero.z);
      inp.aimed = true;
    } else if (!this.locked && Math.hypot(this.pad.rx, this.pad.ry) > 0.25) {
      const a = Input.toWorld(this.pad.rx, -this.pad.ry);
      inp.aim = this.lastAim = Math.atan2(a.x, a.z);
      inp.aimed = true;
    } else inp.aim = this.lastAim;
    inp.light = this.pressed.has('light');
    inp.heavy = this.pressed.has('heavy');
    inp.dodge = this.pressed.has('dodge');
    inp.interact = this.pressed.has('interact');
    inp.potion = this.pressed.has('potion');
    inp.tonic = this.pressed.has('tonic');
    inp.swap = this.pressed.has('swap');
    inp.skill = this.pressed.has('skill1') ? 1 : this.pressed.has('skill2') ? 2 : this.pressed.has('skill3') ? 3 : 0;
    inp.heavyHeld = this.holding('heavy');
    inp.blockHeld = this.blockToggle ? this.guard : this.holding('block');
    inp.lock = this.pressed.has('lock');
    inp.lockTurn = this.locked && this.device === 'pad' ? this.flick : 0;
    // Hitting anything or dodging lowers a guard that was switched on.
    if (inp.dodge || inp.light || inp.heavy || inp.skill) this.guard = false;
    return inp;
  }

  consume(): void {
    this.flick = 0;
    this.pressed.clear();
  }

  /** Drops everything held, for example when a menu opens. */
  reset(): void {
    this.pressed.clear();
    this.held.clear();
    this.guard = false;
  }

  /** Shakes the gamepad: `low` is the heavy motor, `high` the light one, both 0..1. A weaker shake never cuts off a stronger one. */
  shake(low: number, high: number, ms: number): void {
    const force = Math.max(low, high) * this.rumble;
    if (this.device !== 'pad' || !this.actuator || force <= 0.02 || force < this.shaking) return;
    this.shaking = force;
    this.actuator.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: Math.min(1, low * this.rumble), weakMagnitude: Math.min(1, high * this.rumble) }).catch(() => {});
  }

  /** Label for the current device, used in prompts. */
  label(a: Action): string {
    if (this.device === 'pad') return padName(this.padBindings[a]);
    return keyName(this.bindings[a][0] ?? '');
  }
}
