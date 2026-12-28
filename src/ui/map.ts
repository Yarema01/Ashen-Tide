import { tr } from '../i18n';
import { isActive, questFor } from '../sim/quests';
import type { World } from '../sim/world';

const CELL = 3;
const REVEAL = 12;
const PX = 5;

/** Which parts of a level the player has seen, stored as one bit per 3 m cell. */
export class Explored {
  readonly nx: number;
  readonly nz: number;
  readonly bits: Uint8Array;
  version = 0;

  constructor(size: [number, number], text?: string) {
    this.nx = Math.ceil(size[0] / CELL);
    this.nz = Math.ceil(size[1] / CELL);
    this.bits = new Uint8Array(Math.ceil((this.nx * this.nz) / 8));
    if (text) {
      try {
        const raw = atob(text);
        if (raw.length === this.bits.length) for (let i = 0; i < raw.length; i++) this.bits[i] = raw.charCodeAt(i);
      } catch {
        /* a damaged map just starts blank */
      }
    }
  }

  has(i: number, k: number): boolean {
    if (i < 0 || k < 0 || i >= this.nx || k >= this.nz) return false;
    const n = k * this.nx + i;
    return (this.bits[n >> 3] & (1 << (n & 7))) !== 0;
  }

  at(x: number, z: number): boolean {
    return this.has(Math.floor(x / CELL), Math.floor(z / CELL));
  }

  reveal(x: number, z: number, r = REVEAL): boolean {
    let changed = false;
    const c = Math.ceil(r / CELL);
    const ci = Math.floor(x / CELL);
    const ck = Math.floor(z / CELL);
    for (let k = ck - c; k <= ck + c; k++) {
      for (let i = ci - c; i <= ci + c; i++) {
        if (i < 0 || k < 0 || i >= this.nx || k >= this.nz || Math.hypot((i + 0.5) * CELL - x, (k + 0.5) * CELL - z) > r) continue;
        const n = k * this.nx + i;
        const bit = 1 << (n & 7);
        if (this.bits[n >> 3] & bit) continue;
        this.bits[n >> 3] |= bit;
        changed = true;
      }
    }
    if (changed) this.version++;
    return changed;
  }

  text(): string {
    return btoa(String.fromCharCode(...this.bits));
  }
}

/** Draws the level from its distance field: the round minimap and the full map. */
export class MapView {
  readonly explored: Explored;
  private readonly land: HTMLCanvasElement;
  private readonly sheet: HTMLCanvasElement;
  private drawn = -1;
  /** Screen-space box of the walkable ground, in metres: x is world x - z, y is world x + z. */
  private readonly box = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };

  constructor(private readonly w: World) {
    const def = w.level.def;
    this.explored = new Explored(def.size, w.profile.explored[def.id]);
    if (def.kind === 'village' || def.kind === 'arena') this.explored.reveal(def.size[0] / 2, def.size[1] / 2, 200);
    for (let z = 0; z < def.size[1]; z++) for (let x = 0; x < def.size[0]; x++) if (w.level.base.sample(x, z) > 0) {
      const b = this.box;
      b.x0 = Math.min(b.x0, x - z);
      b.x1 = Math.max(b.x1, x - z);
      b.y0 = Math.min(b.y0, x + z);
      b.y1 = Math.max(b.y1, x + z);
    }
    this.land = this.paint();
    this.sheet = document.createElement('canvas');
    this.sheet.width = this.land.width;
    this.sheet.height = this.land.height;
  }

  private paint(): HTMLCanvasElement {
    const { def, base } = this.w.level;
    const c = document.createElement('canvas');
    c.width = def.size[0] * PX;
    c.height = def.size[1] * PX;
    const g = c.getContext('2d')!;
    const img = g.createImageData(c.width, c.height);
    const tone = def.theme === 'ice' || def.theme === 'icehold' ? [150, 172, 188] : def.theme === 'sunken' ? [78, 124, 128] : def.kind === 'dungeon' ? [92, 98, 104] : def.theme === 'forest' ? [96, 122, 88] : def.theme === 'lighthouse' ? [96, 96, 122] : [168, 152, 118];
    for (let y = 0; y < c.height; y++) {
      for (let x = 0; x < c.width; x++) {
        const d = base.sample((x + 0.5) / PX, (y + 0.5) / PX);
        const i = (y * c.width + x) * 4;
        const line = Math.max(0, 1 - Math.abs(d) / 0.42);
        const inside = d > 0 ? 0.82 : 0;
        const shade = 0.72 + Math.min(1, Math.max(0, d) / 4) * 0.28;
        img.data[i] = tone[0] * shade * (1 - line) + 240 * line;
        img.data[i + 1] = tone[1] * shade * (1 - line) + 232 * line;
        img.data[i + 2] = tone[2] * shade * (1 - line) + 205 * line;
        img.data[i + 3] = 255 * Math.max(inside, line * 0.95);
      }
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  /** Map with unexplored ground removed. */
  private current(): HTMLCanvasElement {
    if (this.drawn === this.explored.version) return this.sheet;
    this.drawn = this.explored.version;
    const g = this.sheet.getContext('2d')!;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, this.sheet.width, this.sheet.height);
    g.fillStyle = '#fff';
    const s = CELL * PX;
    for (let k = 0; k < this.explored.nz; k++) for (let i = 0; i < this.explored.nx; i++) if (this.explored.has(i, k)) {
      g.beginPath();
      g.arc((i + 0.5) * s, (k + 0.5) * s, s * 0.95, 0, 7);
      g.fill();
    }
    g.globalCompositeOperation = 'source-in';
    g.drawImage(this.land, 0, 0);
    return this.sheet;
  }

  private marks(g: CanvasRenderingContext2D, scale: number, upright: (x: number, z: number, draw: () => void) => void, labels: boolean): void {
    const { w } = this;
    const { def } = w.level;
    const seen = (x: number, z: number): boolean => this.explored.at(x, z);
    const u = 1 / scale;
    for (const d of w.level.doors) {
      if (d.open || !seen(d.def.x, d.def.z)) continue;
      const c = Math.cos(d.def.rot) * d.def.w * 0.5;
      const s = -Math.sin(d.def.rot) * d.def.w * 0.5;
      g.strokeStyle = d.def.lock ? '#ff8a5c' : '#f0dca8';
      g.lineWidth = 3 * u;
      g.beginPath();
      g.moveTo(d.def.x - c, d.def.z - s);
      g.lineTo(d.def.x + c, d.def.z + s);
      g.stroke();
    }
    const dot = (x: number, z: number, r: number, fill: string, ring = '#0a1418'): void => {
      g.beginPath();
      g.arc(x, z, r * u, 0, 7);
      g.fillStyle = fill;
      g.fill();
      g.lineWidth = 1.5 * u;
      g.strokeStyle = ring;
      g.stroke();
    };
    const text = (x: number, z: number, name: string, color: string): void => {
      const s = tr(name);
      if (labels) upright(x, z, () => {
        g.font = '600 20px "Segoe UI", sans-serif';
        g.textAlign = 'center';
        g.lineWidth = 4;
        g.strokeStyle = 'rgba(8,16,20,.9)';
        g.fillStyle = color;
        g.strokeText(s, 0, -14);
        g.fillText(s, 0, -14);
      });
    };
    for (const c of def.chests) if (!w.interactions.opened.has(c.id) && seen(c.x, c.z) && (!c.requires || w.profile.flags.includes(c.requires))) dot(c.x, c.z, 3, '#e8b64c');
    for (const x of def.exits) if (seen(x.x, x.z)) {
      dot(x.x, x.z, 4.5, '#7fe0d4');
      text(x.x, x.z, x.label, '#c9fff6');
    }
    for (const l of def.lamps) if (seen(l.x, l.z)) {
      const lit = w.profile.lamps.includes(`${def.id}/${l.id}`);
      dot(l.x, l.z, 4.5, lit ? '#ffc65c' : '#5d6a70', lit ? '#fff3cf' : '#0a1418');
      if (lit) text(l.x, l.z, l.name, '#ffe0a0');
    }
    for (const k of def.keys) if (k.quest && isActive(w.profile, k.quest) && !w.profile.keys.includes(k.id) && seen(k.x, k.z)) dot(k.x, k.z, 4, '#c9a4ff', '#f4eaff');
    for (const n of def.npcs) {
      const q = questFor(w.profile, n.id);
      dot(n.x, n.z, q && q.state !== 'waiting' ? 5 : 3.5, q && q.state !== 'waiting' ? '#c9a4ff' : '#f2f0e4');
    }
    if (w.boss && w.boss.state !== 'done' && seen(w.boss.enemy.homeX, w.boss.enemy.homeZ)) dot(w.boss.enemy.homeX, w.boss.enemy.homeZ, 6, '#d8402f', '#ffd9b0');
    const lost = w.profile.lost;
    if (lost?.level === def.id) dot(lost.x, lost.z, 5, '#58e0e6', '#eaffff');
  }

  private hero(g: CanvasRenderingContext2D, x: number, z: number, facing: number, u: number): void {
    g.save();
    g.translate(x, z);
    g.rotate(-facing);
    g.beginPath();
    g.moveTo(0, 8 * u);
    g.lineTo(5.5 * u, -6 * u);
    g.lineTo(0, -3 * u);
    g.lineTo(-5.5 * u, -6 * u);
    g.closePath();
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#0a1418';
    g.lineWidth = 1.5 * u;
    g.fill();
    g.stroke();
    g.restore();
  }

  /** Minimap: turned like the camera, centred on the player. */
  mini(c: HTMLCanvasElement, x: number, z: number, facing: number): void {
    const g = c.getContext('2d')!;
    const scale = 3.6;
    const k = scale * Math.SQRT1_2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    // Screen right is world (1, -1) and screen down is world (1, 1).
    g.setTransform(k, k, -k, k, c.width / 2 - (x - z) * k, c.height / 2 - (x + z) * k);
    g.imageSmoothingEnabled = true;
    g.drawImage(this.current(), 0, 0, this.w.level.def.size[0], this.w.level.def.size[1]);
    this.marks(g, scale, () => {}, false);
    g.fillStyle = '#ff5a48';
    for (const e of this.w.enemies) {
      if (e.state === 'idle' || e.state === 'dead' || e.dormant || e.def.ai === 'dummy' || Math.hypot(e.x - x, e.z - z) > 26) continue;
      g.beginPath();
      g.arc(e.x, e.z, 2.6 / scale, 0, 7);
      g.fill();
    }
    this.hero(g, x, z, facing, 1 / scale);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** Full map, fitted to the canvas with the same orientation as the camera. */
  full(c: HTMLCanvasElement, x: number, z: number, facing: number): void {
    const g = c.getContext('2d')!;
    const [sx, sz] = this.w.level.def.size;
    const b = this.box;
    const k = Math.min((c.width - 140) / (b.x1 - b.x0), (c.height - 90) / (b.y1 - b.y0), 7);
    const scale = k * Math.SQRT2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    const ox = c.width / 2 - ((b.x0 + b.x1) / 2) * k;
    const oy = c.height / 2 + 8 - ((b.y0 + b.y1) / 2) * k;
    g.setTransform(k, k, -k, k, ox, oy);
    g.drawImage(this.current(), 0, 0, sx, sz);
    const upright = (wx: number, wz: number, draw: () => void): void => {
      g.save();
      g.setTransform(1, 0, 0, 1, ox + (wx - wz) * k, oy + (wx + wz) * k);
      draw();
      g.restore();
    };
    this.marks(g, scale / 1.6, upright, true);
    this.hero(g, x, z, facing, 2 / scale);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
}
