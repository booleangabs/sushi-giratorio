// Hand-authored pixel art, drawn in code. Style: shaded fills (light from the top left) + colored outlines.
type C = string | null;
export type Expr = 'idle' | 'happy' | 'angry';
const hex = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number): string => {
  const x = hex(a), y = hex(b);
  return '#' + x.map((n, i) => Math.round(n + (y[i] - n) * t).toString(16).padStart(2, '0')).join('');
};
const hi = (c: string): string => mix(c, '#fff3d0', 0.4);
const lo = (c: string): string => mix(c, '#3b2a78', 0.35);
const INK = '#1d1540', NORI = '#2d4a3e', RICE = '#fff2dc', SALMON = '#ff7a59';
const shade = (c: string, s: number): string => (s > 0.45 ? hi(c) : s < -0.45 ? lo(c) : c);

class Cv {
  p: C[];
  constructor(readonly w = 32, readonly h = w) { this.p = Array(w * h).fill(null); }
  set(x: number, y: number, c: C): void {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y * this.w + x] = c;
  }
  get(x: number, y: number): C { return this.p[Math.round(y) * this.w + Math.round(x)] ?? null; }
  rect(x: number, y: number, w: number, h: number, c: string): void {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  /** Beveled box: light top edge, dark bottom edge. */
  box(x: number, y: number, w: number, h: number, c: string): void {
    this.rect(x, y, w, h, c); this.rect(x, y, w, 1, hi(c)); this.rect(x, y + h - 1, w, 1, lo(c));
  }
  blob(cx: number, cy: number, rx: number, ry: number, c: string, lit = true): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, lit ? shade(c, -dx * 0.5 - dy * 0.75) : c);
      }
    }
  }
  poly(pts: [number, number][], c: string, lit = true): void {
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.floor(Math.min(...xs)), x1 = Math.ceil(Math.max(...xs)), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2 || 1, hh = (y1 - y0) / 2 || 1;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i], [xj, yj] = pts[j];
          if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
        }
        if (inside) this.set(x, y, lit ? shade(c, (-(px - cx) / hw) * 0.5 - ((py - cy) / hh) * 0.75) : c);
      }
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: string, onlyOver = false): void {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
      if (!onlyOver || this.get(x, y)) this.set(x, y, c);
    }
  }
  ring(cx: number, cy: number, r: number, c: string): void {
    for (let a = 0; a < 24; a++) this.set(cx + Math.cos((a * Math.PI) / 12) * r, cy + Math.sin((a * Math.PI) / 12) * r, c);
  }
  recolor(y0: number, y1: number, from: string[], to: string): void {
    for (let y = y0; y < y1; y++) for (let x = 0; x < this.w; x++) { const c = this.get(x, y); if (c && from.includes(c)) this.set(x, y, to); }
  }
  stamp(o: Cv, ox: number, oy: number): void {
    o.p.forEach((c, i) => { if (c) this.set((i % o.w) + ox, Math.floor(i / o.w) + oy, c); });
  }
  /** Colored outline: each outside pixel takes a dark version of the fill beside it. */
  finish(): void {
    const src = this.p.slice();
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (src[y * this.w + x]) continue;
        for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          const n = x + dx >= 0 && x + dx < this.w ? src[(y + dy) * this.w + x + dx] : null;
          if (n) { this.p[y * this.w + x] = mix(n, INK, 0.62); break; }
        }
      }
    }
  }
}

const cache = new Map<string, string>();
function mk(key: string, w: number, h: number, draw: (c: Cv) => void, outline = true): string {
  const hit = cache.get(key); if (hit) return hit;
  const cv = new Cv(w, h); draw(cv); if (outline) cv.finish();
  const el = document.createElement('canvas'); el.width = w; el.height = h;
  const g = el.getContext('2d')!;
  cv.p.forEach((c, i) => { if (c) { g.fillStyle = c; g.fillRect(i % w, Math.floor(i / w), 1, 1); } });
  const url = el.toDataURL(); cache.set(key, url); return url;
}

// ---------- sushi ----------
const mound = (c: Cv, y = 22): void => { c.blob(16, y, 10, 6, RICE); c.set(11, y - 3, '#ffffff'); };
const nigiri = (c: Cv, top: string): void => { mound(c); c.blob(16, 16, 12.5, 6, top); };
const ART: Record<string, (c: Cv) => void> = {
  nigiri: (c) => { nigiri(c, SALMON); for (const i of [-7, -3, 1, 5]) c.line(16 + i, 12, 18 + i, 19, '#ffc2ad', true); },
  sashimi: (c) => {
    c.blob(16, 24, 13, 4, '#9ad18b'); c.blob(25, 24, 3, 2.5, '#8fd14f');
    for (const [x, y] of [[22, 18], [16, 15], [10, 18]] as const) { c.blob(x, y, 6.5, 4.5, '#ff6b7a'); c.line(x - 4, y, x + 3, y - 1, '#ffd1d6', true); }
  },
  onigiri: (c) => {
    c.poly([[16, 4], [27, 24], [25, 27], [7, 27], [5, 24]], '#fff4e0');
    c.poly([[8, 20], [24, 20], [26, 25], [25, 27], [7, 27], [6, 25]], NORI); c.blob(16, 12, 2, 2, '#e0507a', false);
  },
  tako: (c) => {
    nigiri(c, '#b0578a'); c.blob(27, 20, 3, 2, '#b0578a');
    for (const [x, y] of [[9, 15], [13, 14], [17, 14], [21, 15], [11, 18], [16, 18], [21, 18]] as const) c.set(x, y, '#f6c9dc');
  },
  ikura: (c) => {
    c.box(8, 15, 16, 12, NORI); c.blob(16, 15, 8, 3, RICE);
    for (const [x, y] of [[12, 12], [16, 11], [20, 12], [14, 14], [18, 14]] as const) { c.blob(x, y, 2.3, 2.3, '#ff8a2b'); c.set(x - 1, y - 1, '#fff1c9'); }
  },
  camarao: (c) => {
    mound(c, 23);
    for (let i = 0; i < 6; i++) c.blob(8 + i * 3.4, 16 - Math.sin((i / 5) * Math.PI) * 2, 2.9, 5, i % 2 ? '#ff8d3f' : '#ff9a4a');
    c.poly([[24, 14], [30, 11], [30, 20], [25, 19]], '#ff6b3b');
  },
  maki: (c) => {
    for (const [x, y, r] of [[21, 13, 7], [11, 19, 7.5]] as const) {
      c.blob(x, y, r, r, NORI); c.blob(x, y, r - 2, r - 2, RICE);
      c.blob(x - 1, y - 1, 2.2, 2.2, SALMON); c.blob(x + 2, y + 2, 1.6, 1.6, '#7ccf5a'); c.set(x - 2, y - 2, '#ffe0d4');
    }
  },
  tamago: (c) => {
    mound(c); c.blob(16, 16, 12, 5.5, '#ffd23f');
    for (const y of [14, 16, 18]) c.line(6, y, 26, y, '#f4a81f', true);
    c.box(14, 10, 4, 17, NORI);
  },
  temaki: (c) => {
    c.poly([[8, 28], [12, 9], [28, 15]], NORI); c.line(9, 27, 20, 12, '#4a6e5a', true);
    c.blob(20, 12, 6, 2, RICE); c.blob(17, 9, 3.5, 3, SALMON); c.blob(22, 9, 2.5, 3, '#7ccf5a'); c.blob(26, 11, 2, 2, '#ff8a2b');
  },
  gyoza: (c) => {
    c.poly([[4, 22], [8, 13], [16, 10], [24, 13], [28, 22], [26, 25], [6, 25]], '#f4cf86');
    c.poly([[5, 22], [27, 22], [26, 25], [6, 25]], '#c98a3d', false);
    for (const [a, b, d, e] of [[9, 14, 10, 19], [13, 12, 14, 18], [17, 11, 17, 17], [21, 12, 20, 18], [24, 14, 23, 19]] as const) c.line(a, b, d, e, '#d9a85a', true);
  },
  rainbow: (c) => {
    nigiri(c, '#ff5a5f');
    const tones = ['#ff5a5f', hi('#ff5a5f'), lo('#ff5a5f')];
    ['#ff5a5f', '#ffa23a', '#ffe03a', '#5fd16a', '#3aa0ff', '#a05fff'].forEach((col, i) => c.recolor(10 + i * 2, 12 + i * 2, tones, col));
  },
};
export const sushiSprite = (name: string): string => mk(`s|${name}`, 32, 32, ART[name]);

// ---------- people ----------
interface Look { kid?: boolean; band?: boolean; strand?: string; skin: string; hair: string; style: number; top: string; trim: string; neck?: string; beard?: boolean; stache?: boolean; cap?: string; pearls?: boolean }
const CHEFS: Record<string, Look> = {
  chef0: { skin: '#f3c08f', hair: '#3b2a20', style: 0, top: '#fffaf2', trim: '#fffaf2', neck: '#ff5a5f' },
  chef1: { skin: '#f6cfa6', hair: '#15131f', style: 1, top: '#fffaf2', trim: '#fffaf2', neck: '#ff8fb1' },
  chef2: { skin: '#e7b184', hair: '#15131f', style: 3, top: '#fffaf2', trim: '#fffaf2', neck: '#4f8bff' },
  chef3: { skin: '#f1c9a0', hair: '#7a4a2a', style: 2, top: '#fffaf2', trim: '#fffaf2', neck: '#4fbf67' },
  chef5: { skin: '#c99a63', hair: '#3a2216', style: 4, top: '#fffaf2', trim: '#fffaf2', neck: '#ffc93c', kid: true, band: true, strand: '#e0343c' },
  ass1: { skin: '#d9a06e', hair: '#2b2b2b', style: 0, top: '#fffaf2', trim: '#fffaf2', neck: '#4f8bff', stache: true },
  ass2: { skin: '#f1c9a0', hair: '#c9c9d6', style: 2, top: '#fffaf2', trim: '#fffaf2', neck: '#ff8fb1' },
  chef4: { skin: '#d9a06e', hair: '#2b2b2b', style: 0, top: '#fffaf2', trim: '#fffaf2', neck: '#ff9a3a', stache: true },
};
const GUESTS: Look[] = [
  { skin: '#f1c49a', hair: '#222233', style: 3, top: '#3fae6a', trim: '#2b7d4c' },
  { skin: '#e2a574', hair: '#5b3320', style: 1, top: '#8e5bd1', trim: '#6a3fae' },
  { skin: '#f5d0b0', hair: '#c9c9d6', style: 2, top: '#f2b84a', trim: '#d98e2a', pearls: true },
  { skin: '#c98c5c', hair: '#3a2a22', style: 0, top: '#d9534f', trim: '#a63a38', beard: true, cap: '#3a6ed0' },
];
const FITS: Record<string, [string, string, string]> = { fit1: ['#3949ab', '#ffffff', '#c5cae9'], fit2: ['#ad1457', '#f8bbd0', '#f8bbd0'], fit3: ['#f9a825', '#b71c1c', '#b71c1c'] };

const KT: Record<string, string> = { ninja: '#22223a', tourist: '#ff7ab0', inspector: '#2e4a7a', critic: '#1a1a1a', grandma: '#b8a1e8', influencer: '#ff5a9e', kid: '#4fc3f7' };
function figure(L: Look, kind: string, hat: string, fit: string, expr: Expr, frame: number): Cv {
  const b = new Cv(32), F = FITS[fit], skin = L.skin;
  if (L.style === 1) b.blob(16, 18, 11, 11, L.hair);
  if (L.style === 4) for (const [x, y] of [[6.5, 12], [25.5, 12], [7, 17.5], [25, 17.5], [8.5, 22], [23.5, 22]] as const) b.blob(x, y, 3, 3, L.hair);
  b.rect(14, 20, 4, 4, lo(skin));
  b.poly(L.kid ? [[7, 32], [8, 26], [12, 23], [20, 23], [24, 26], [25, 32]] : [[4, 32], [6, 25], [11, 22], [21, 22], [26, 25], [28, 32]], F ? F[0] : kind === 'vip' ? '#2a2a48' : KT[kind] ?? L.top);
  if (F) { b.poly([[12, 22], [20, 22], [16, 29]], F[1]); b.rect(6, 29, 20, 3, F[2]); }
  else if (kind === 'chef') {
    b.poly([[12, 22], [20, 22], [16, 28]], L.neck ?? '#ff5a5f'); b.set(14, 29, '#8e9ac9'); b.set(18, 29, '#8e9ac9');
  } else {
    b.poly([[12, 22], [20, 22], [16, 26]], kind === 'vip' ? '#ffc93c' : L.trim);
    if (kind === 'vip') { b.poly([[11, 24], [16, 26], [11, 28]], '#ff5a5f'); b.poly([[21, 24], [16, 26], [21, 28]], '#ff5a5f'); b.blob(16, 26, 1.5, 1.5, '#ffc93c'); }
    if (L.pearls) for (const [x, y] of [[12, 24], [13, 25], [14, 26], [18, 26], [19, 25], [20, 24]] as const) b.set(x, y, '#ffffff');
  }
  b.blob(8, 15, 1.8, 2.2, skin); b.blob(24, 15, 1.8, 2.2, skin);
  b.blob(16, 14, L.kid ? 8.6 : 8, L.kid ? 8.6 : 8, skin);
  if (L.kid) { b.rect(8, 17, 3, 2, '#ff8f9a'); b.rect(22, 17, 3, 2, '#ff8f9a'); }
  const flush = kind === 'rush' || expr === 'angry';
  if (flush || expr === 'happy') { b.rect(9, 17, 2, 1, flush ? '#ff7a6a' : '#ff9a9a'); b.rect(22, 17, 2, 1, flush ? '#ff7a6a' : '#ff9a9a'); }
  // hair
  const h = L.hair;
  b.blob(16, 8.5, 9, 4.5, h);
  if (L.style === 1) { b.rect(7, 10, 2, 9, h); b.rect(24, 10, 2, 9, h); }
  if (L.style === 2) b.blob(16, 3.5, 3.5, 3, h);
  if (L.style === 4) for (const [x, y] of [[9, 8], [13, 5.5], [17.5, 5], [21.5, 6], [24.5, 9.5]] as const) b.blob(x, y, 3.4, 3.2, h);
  if (L.strand) { b.line(10, 6, 9, 14, L.strand); b.line(11, 6, 10, 13, L.strand); }
  if (L.band) ['#ff4f6d', '#ff9a3a', '#ffe03a', '#5fd16a', '#3aa0ff', '#a05fff'].forEach((col, k) => {
    for (let x = 8 + Math.round(k * 2.8); x < 8 + Math.round((k + 1) * 2.8); x++) { const y = 8 + Math.round(((x - 16) / 8) ** 2 * 3); b.set(x, y, col); b.set(x, y + 1, col); }
  });
  if (L.style === 3) for (const p of [[[9, 8], [10, 2], [14, 7]], [[13, 7], [16, 1], [19, 7]], [[18, 7], [22, 2], [23, 8]]] as [number, number][][]) b.poly(p, h);
  if (kind === 'ninja') { b.blob(16, 13, 8.9, 8.9, '#22223a'); b.rect(9, 13, 15, 5, skin); }
  // face
  if (L.beard) b.blob(16, 19.5, 6.5, 4, h);
  if (L.stache || kind === 'picky') { b.blob(16, 18, 4.5, 1.6, kind === 'picky' ? '#4a3a3a' : h); b.set(11, 17, '#4a3a3a'); b.set(21, 17, '#4a3a3a'); }
  if (expr === 'happy') {
    for (const x of [12, 20]) { b.set(x - 1, 16, INK); b.set(x, 15, INK); b.set(x + 1, 16, INK); }
    b.rect(14, 19, 5, 2, INK); b.rect(15, 20, 3, 1, '#ff7a8a');
  } else if (expr === 'angry') {
    b.rect(12, 16, 2, 1, INK); b.rect(19, 16, 2, 1, INK);
    b.line(10, 13, 14, 15, INK); b.line(22, 13, 19, 15, INK);
    b.set(14, 20, '#9a4640'); b.rect(15, 19, 3, 1, '#9a4640'); b.set(18, 20, '#9a4640');
  } else {
    const eh = L.kid ? 3 : 2;
    b.rect(12, 15, 2, eh, INK); b.rect(19, 15, 2, eh, INK); b.rect(15, 19, 3, 1, '#9a4640');
  }
  if (kind === 'picky' || kind === 'grandma') {
    const g = kind === 'picky' ? '#4a4a6a' : '#a0a0b8';
    b.ring(12.5, 15.5, 3.2, g); b.ring(19.5, 15.5, 3.2, g); b.set(16, 15, g); b.set(15, 15, g);
  }
  // headwear
  if (L.cap) { b.blob(16, 7.5, 9, 4.5, L.cap); b.rect(6, 11, 15, 2, lo(L.cap)); }
  if (kind === 'vip') { b.box(8, 6, 16, 2, '#2a2a45'); b.box(11, 0, 10, 6, '#2a2a45'); b.rect(11, 4, 10, 1, '#ffc93c'); }
  if (kind === 'rush') { b.rect(8, 8, 16, 2, '#ff5a5f'); b.blob(26, 12 + frame * 2, 1.6, 2.2, '#9fe3ff'); }
  if (kind === 'influencer') { b.box(23, 17, 5, 8, '#2a2a45'); b.rect(24, 18, 3, 5, '#7ee0d6'); b.set(28, 16, '#ffffff'); b.set(27, 15, '#ffffff'); }
  if (kind === 'tourist') { b.rect(4, 8, 24, 2, '#f2d16b'); b.blob(16, 6, 7, 3.5, '#f2d16b'); b.rect(9, 7, 14, 1, '#e0343c'); b.box(21, 26, 7, 5, '#3a3a52'); }
  if (kind === 'inspector') { b.blob(16, 7.5, 9, 4.5, '#2e4a7a'); b.rect(6, 11, 15, 2, '#1d3258'); b.set(15, 8, '#ffc93c'); b.set(16, 8, '#ffc93c'); b.box(22, 24, 7, 8, '#fffaf2'); b.rect(23, 26, 5, 1, '#8e9ac9'); b.rect(23, 28, 5, 1, '#8e9ac9'); }
  if (kind === 'critic') { b.blob(17, 7, 9, 4, '#1a1a1a'); b.set(17, 3, '#1a1a1a'); b.rect(10, 14, 6, 3, INK); b.rect(17, 14, 6, 3, INK); b.set(16, 15, INK); b.poly([[15, 23], [17, 23], [18, 31], [14, 31]], '#e0343c'); }
  if (hat === 'hat1') { b.rect(8, 7, 16, 3, '#e8453c'); b.poly([[23, 8], [29, 5], [29, 12]], '#e8453c'); b.set(15, 8, '#ffffff'); b.set(19, 8, '#ffffff'); }
  if (hat === 'hat2') { b.blob(11, 4, 4, 3.5, '#fffaf2'); b.blob(16, 3, 4.5, 3.5, '#fffaf2'); b.blob(21, 4, 4, 3.5, '#fffaf2'); b.box(9, 6, 14, 3, '#fffaf2'); }
  if (hat === 'hat3') {
    b.box(10, 5, 12, 4, '#ffd600');
    for (const x of [10, 15, 20]) b.poly([[x, 5], [x + 1, 1], [x + 2, 5]], '#ffd600');
    b.set(13, 7, '#ff4f6d'); b.set(18, 7, '#4f8bff');
  }
  return b;
}
export interface Who { chef?: string; look?: number; kind?: string; hat?: string; fit?: string }
export function portrait(w: Who, expr: Expr = 'idle', frame = 0): string {
  let L = w.chef ? CHEFS[w.chef] ?? CHEFS.chef0 : GUESTS[(w.look ?? 0) % GUESTS.length];
  const kind = w.chef ? 'chef' : w.kind ?? 'normal';
  if (!w.chef && kind === 'grandma') L = GUESTS[2];
  if (!w.chef && kind === 'kid') L = { ...L, kid: true };
  if (!w.chef && kind === 'ninja') L = { ...L, style: 0 };
  return mk(`p|${w.chef ?? ''}${w.look ?? ''}|${kind}|${w.hat ?? ''}|${w.fit ?? ''}|${expr}|${frame}`, 32, 32,
    (c) => c.stamp(figure(L, kind, w.hat ?? '', w.fit ?? '', expr, frame), 0, frame));
}

// ---------- icons (16 px) ----------
const heart = (c: Cv, col: string): void => { c.blob(5.5, 6, 3.6, 3.2, col); c.blob(10.5, 6, 3.6, 3.2, col); c.poly([[2, 7], [14, 7], [8, 14]], col); };
const ICONS: Record<string, (c: Cv) => void> = {
  heart: (c) => { heart(c, '#ff4f6d'); c.set(4, 4, '#ffd0d8'); },
  broken: (c) => { heart(c, '#a8405a'); for (const [x, y] of [[8, 3], [7, 5], [9, 7], [8, 9], [9, 11]] as const) c.set(x, y, null); },
  coin: (c) => { c.blob(8, 8, 6, 6, '#ffc93c'); c.blob(8, 8, 3.8, 3.8, '#f2a81d', false); c.rect(7, 5, 2, 6, '#ffe27a'); },
  star: (c) => c.poly([[8, 1], [10, 6], [15, 6], [11, 9], [13, 14.5], [8, 11.5], [3, 14.5], [5, 9], [1, 6], [6, 6]], '#ffc93c'),
  star0: (c) => c.poly([[8, 1], [10, 6], [15, 6], [11, 9], [13, 14.5], [8, 11.5], [3, 14.5], [5, 9], [1, 6], [6, 6]], '#4a5499', false),
  snow: (c) => { c.line(8, 1, 8, 14, '#bfeaff'); c.line(2, 4.5, 14, 11, '#bfeaff'); c.line(2, 11, 14, 4.5, '#bfeaff'); c.blob(8, 8, 1.5, 1.5, '#ffffff', false); },
  swap: (c) => {
    c.line(2, 5, 11, 5, '#7ee0d6'); c.line(2, 4, 11, 4, '#7ee0d6'); c.poly([[10, 1], [15, 4.5], [10, 8]], '#7ee0d6');
    c.line(5, 11, 14, 11, '#ffc93c'); c.line(5, 12, 14, 12, '#ffc93c'); c.poly([[6, 8], [1, 11.5], [6, 15]], '#ffc93c');
  },
  sponge: (c) => {
    c.box(2, 6, 12, 8, '#ffd84a'); c.rect(2, 11, 12, 3, '#4fbf67');
    for (const [x, y] of [[4, 8], [8, 7], [11, 9], [6, 10]] as const) c.set(x, y, '#e0a81c');
    c.blob(12, 3, 2, 2, '#cdf0ff'); c.blob(8, 2, 1.3, 1.3, '#cdf0ff');
  },
  trophy: (c) => {
    c.blob(3, 5, 2, 2.5, '#e0a81c', false); c.blob(13, 5, 2, 2.5, '#e0a81c', false);
    c.poly([[4, 1], [12, 1], [11, 8], [9, 10], [7, 10], [5, 8]], '#ffc93c'); c.rect(7, 10, 2, 2, '#e0a81c'); c.box(5, 12, 6, 3, '#e0a81c');
  },
  house: (c) => { c.poly([[8, 1], [15, 8], [1, 8]], '#ff5a5f'); c.box(3, 8, 10, 7, RICE); c.rect(7, 10, 2, 5, '#8a5a35'); },
  bag: (c) => { c.line(6, 5, 6, 2, '#8a3a50'); c.line(6, 2, 10, 2, '#8a3a50'); c.line(10, 2, 10, 5, '#8a3a50'); c.box(3, 5, 10, 10, '#ff9aa2'); },
  chart: (c) => { c.box(2, 9, 3, 6, '#7ee0d6'); c.box(6, 5, 3, 10, '#ffc93c'); c.box(10, 2, 3, 13, '#ff5a5f'); },
  gear: (c) => {
    for (let a = 0; a < 8; a++) c.blob(8 + Math.cos((a * Math.PI) / 4) * 6, 8 + Math.sin((a * Math.PI) / 4) * 6, 1.6, 1.6, '#b8c0ff');
    c.blob(8, 8, 5.5, 5.5, '#b8c0ff');
    for (let y = 6; y < 10; y++) for (let x = 6; x < 10; x++) c.set(x, y, null);
  },
  book: (c) => { c.box(2, 2, 12, 12, '#4f8bff'); c.rect(4, 4, 8, 8, '#fffaf2'); c.rect(5, 6, 6, 1, '#8e9ac9'); c.rect(5, 8, 6, 1, '#8e9ac9'); c.rect(5, 10, 4, 1, '#8e9ac9'); },
  smile: (c) => {
    c.blob(8, 8, 6.5, 6.5, '#ffd84a'); c.rect(5, 6, 1, 2, INK); c.rect(10, 6, 1, 2, INK);
    for (const [x, y] of [[5, 10], [6, 11], [7, 11], [8, 11], [9, 11], [10, 10]] as const) c.set(x, y, INK);
  },
};
export const iconUrl = (name: string): string => mk(`i|${name}`, 16, 16, ICONS[name]);
export const ic = (name: string): string => `<i class="ic" style="background-image:url(${iconUrl(name)})"></i>`;
export function hydrateIcons(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-ic]').forEach((e) => { e.style.backgroundImage = `url(${iconUrl(e.dataset.ic!)})`; e.classList.add('ic'); });
}

// ---------- textures, logo ----------
const WAVE = ['#2ec0bd', '#23acb0', '#198f9d', '#127487', '#1ba3a8'];
function theme(): Record<string, string> {
  const table = mk('t|table', 16, 16, (c) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = Math.min(...[[0, 0], [16, 0], [8, 8], [0, 16], [16, 16]].map(([a, b]) => Math.hypot(x + 0.5 - a, y + 0.5 - b)));
      c.set(x, y, d > 7.4 && d < 8.4 ? '#0f6479' : WAVE[Math.min(3, Math.floor(d / 2.1))]);
    }
  }, false);
  const plate = mk('t|plate', 64, 64, (c) => {
    c.blob(32, 32, 31, 31, '#d9cbb8'); c.blob(32, 32, 28, 28, '#fffaf2', false);
    for (let a = 0; a < 28; a++) { const r = (a * Math.PI * 2) / 28; c.blob(32 + Math.cos(r) * 24.5, 32 + Math.sin(r) * 24.5, 1.2, 1.2, a % 2 ? '#4a5cc8' : '#8e9ae0', false); }
    for (let a = 0; a < 90; a++) { const r = (a * Math.PI * 2) / 90; c.set(32 + Math.cos(r) * 21, 32 + Math.sin(r) * 21, '#eadfcb'); }
    c.set(14, 18, '#ffffff'); c.set(15, 17, '#ffffff');
  });
  const dish = (full: boolean) => mk(`t|dish${full}`, 16, 16, (c) => {
    c.blob(8, 8, 7.5, 7.5, full ? '#fffdf8' : '#f1e5cd', false); c.ring(8, 8, 6.8, full ? '#cdbd9e' : '#d3c19b');
    if (!full) c.blob(8, 8, 5, 5, '#e6d6b8', false);
  }, false);
  const belt = mk('t|belt', 16, 16, (c) => {
    for (let y = 0; y < 16; y++) c.rect(0, y, 16, 1, y % 4 === 0 ? '#4a58b0' : y % 4 === 3 ? '#1f2556' : '#2f3880');
  }, false);
  const noren = mk('t|noren', 32, 24, (c) => {
    c.rect(0, 0, 32, 24, '#e8453c'); c.rect(0, 0, 32, 3, '#a82c3c'); c.rect(0, 22, 32, 2, '#a82c3c');
    c.rect(0, 3, 1, 19, '#a82c3c'); c.rect(31, 3, 1, 19, '#a82c3c'); c.ring(16, 12, 5, '#fffaf2'); c.blob(16, 12, 2, 2, '#fffaf2', false);
  }, false);
  return { '--t-table': table, '--t-plate': plate, '--t-dish': dish(false), '--t-dish-full': dish(true), '--t-belt': belt, '--t-noren': noren };
}
export function applyTheme(): void {
  for (const [k, v] of Object.entries(theme())) document.documentElement.style.setProperty(k, `url(${v})`);
}
const FONT: Record<string, string> = {
  S: '.####|#....|#....|.###.|....#|....#|####.', U: '#...#|#...#|#...#|#...#|#...#|#...#|.###.',
  H: '#...#|#...#|#...#|#####|#...#|#...#|#...#', I: '#####|..#..|..#..|..#..|..#..|..#..|#####',
  G: '.###.|#...#|#....|#.###|#...#|#...#|.###.', R: '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
  A: '.###.|#...#|#...#|#####|#...#|#...#|#...#', T: '#####|..#..|..#..|..#..|..#..|..#..|..#..',
  O: '.###.|#...#|#...#|#...#|#...#|#...#|.###.', Ó: '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
};
export const logoUrl = (): string => mk('logo', 61, 26, (c) => {
  const word = (s: string, y: number): void => {
    const x0 = Math.round((61 - (s.length * 6 - 1)) / 2);
    [...s].forEach((ch, k) => FONT[ch].split('|').forEach((row, j) => [...row].forEach((v, i) => {
      if (v !== '#') return;
      c.set(x0 + k * 6 + i, y + j + 1, '#f08a24');
      c.set(x0 + k * 6 + i, y + j, j < 2 ? '#ffe27a' : '#ffc93c');
    })));
    if (s.includes('Ó')) { const k = s.indexOf('Ó'); c.set(x0 + k * 6 + 3, y - 2, '#ffe27a'); c.set(x0 + k * 6 + 2, y - 1, '#ffe27a'); }
  };
  word('SUSHI', 3); word('GIRATÓRIO', 15);
});

// ---------- pets and helpers ----------
const cat = (c: Cv, body: string, acc: string, bow = false): void => {
  c.blob(16, 23, 8, 7, body); c.blob(16, 13, 7.5, 6.5, body);
  c.poly([[9.5, 9], [10, 3], [14.5, 7]], body); c.poly([[22.5, 9], [22, 3], [17.5, 7]], body);
  c.poly([[11, 8], [11.2, 5], [13, 7]], acc, false); c.poly([[21, 8], [20.8, 5], [19, 7]], acc, false);
  c.rect(12, 12, 2, 2, INK); c.rect(19, 12, 2, 2, INK); c.set(16, 15, '#ff8f9a'); c.set(15, 16, INK); c.set(17, 16, INK);
  c.rect(9, 15, 2, 1, '#ff9a9a'); c.rect(22, 15, 2, 1, '#ff9a9a');
  if (bow) { c.poly([[11, 19], [16, 21], [11, 23]], '#e0343c'); c.poly([[21, 19], [16, 21], [21, 23]], '#e0343c'); c.blob(16, 21, 1.5, 1.5, '#e0343c'); }
  else { c.rect(11, 19, 10, 2, acc); c.blob(16, 21.5, 1.5, 1.5, '#ffc93c'); c.blob(25.5, 16, 2.4, 4, body); }
};
export function propSprite(id: string): string {
  if (id === 'helper1') return portrait({ chef: 'ass1' });
  if (id === 'helper2') return portrait({ chef: 'ass2' });
  return mk(`o|${id}`, 32, 32, (c) => {
    if (id === 'pet1') cat(c, '#fffaf2', '#ff5a5f');
    else if (id === 'pet2') cat(c, '#ffc93c', '#b71c1c');
    else if (id === 'pet3') cat(c, '#3a3a52', '#ffc93c');
    else if (id === 'pet4') cat(c, '#ffb3d1', '#7ee0d6');
    else if (id === 'helper4') cat(c, '#9a9ab0', '#ff8fb1', true);
    else {
      c.line(16, 3, 16, 8, '#7a8fa5'); c.blob(16, 3.5, 1.8, 1.8, '#ff5a5f');
      c.box(8, 9, 16, 12, '#9fb4c8'); c.rect(11, 13, 3, 3, '#7ee0d6'); c.rect(18, 13, 3, 3, '#7ee0d6'); c.rect(12, 18, 8, 2, '#3a4a5a');
      c.box(10, 22, 12, 8, '#7a8fa5'); c.rect(6, 23, 4, 2, '#9fb4c8'); c.rect(22, 23, 4, 2, '#9fb4c8');
    }
  });
}