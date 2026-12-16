import { SUSHI, RAINBOW_IMG } from './assets';
import { duckMusic, setBpm, setMusic, sfx } from './audio';
import { applyTheme, hydrateIcons, ic, portrait, type Expr } from './pixel';
import { POWERS, type Power, applySettings, avatar, award, buzz, has, persist, save } from './save';
import { showLobby, showResult } from './lobby';

// ====================== TUNING (edit these) ======================
// --- table & belts ---
const CAP = 10;                 // spots on the rotating plate
const NB = 6;                   // number of conveyor belts
const DEPTH = 6;                // sushi visible per belt
const SPIN = 0.5;               // plate rotation speed (rad/s)
const SPIN_FRENZY = 0.7;        // ... during frenzy
const SERVE_INTERVAL = 0.12;    // seconds between "has sushi reached customer?" checks
const BELT_BIAS = 0.3;          // chance a new belt sushi is something a customer wants
const BELT_BIAS_FRENZY = 0.6;   // ... during frenzy
const MAX_SAME_IN_ROW = 2;      // never more than this many identical sushi in a row on a belt
const REPEAT_WEIGHT = 0.6;      // weight of repeating the previous sushi (1 = no penalty)
// --- levels ---
const SUSHI_TYPES_START = 4;    // sushi kinds on level 1 (+1 per level, up to all of them)
const FIRST_LEVEL_ORDERS = 5;   // orders to finish level 1
const ORDERS_BASE = 5;          // orders per level: BASE, +1 from level 25, +1 more from level 50
const ZEN_EVERY = 5;            // a zen bonus round after every Nth level
// --- customers ---
const PATIENCE_START = 44;      // seconds a customer waits = START - level * PER_LEVEL ...
const PATIENCE_PER_LEVEL = 1.1; // up to level 20, then a very slow decline
const PATIENCE_MIN = 17;
const RUSH_MIN = 14;            // nobody waits less than one plate turn (~12.6s)
const LIFE_EVERY = 10;          // a lost life returns every N levels
const PATIENCE_WARN_FRAC = 0.3; // patience bar turns red below this fraction
const CUSTOMER_START_DELAYS = [0, 0.3, 0.6, 0.9]; // seconds until each customer first appears
const RESPAWN_DELAY = 0.9;      // delay before a served seat gets a new customer
const FRENZY_RESPAWN_DELAY = 0.15;
const STRAY_RESPAWN_DELAY = 1.2;// delay after a customer storms off (a stray dish lands on the plate)
// --- scoring & modes ---
const POINTS_PER_PIECE = 10;
const ORDER_BONUS_BASE = 5;     // bonus for finishing an order ...
const ORDER_BONUS_SPEED = 10;   // ... plus up to this much for finishing it quickly
const FRENZY_TIME = 15;         // seconds
const FRENZY_MULT = 3;          // score multiplier in frenzy
const FRENZY_PER_ORDER = 0.2;   // meter gained per finished order (1 = full)
const ZEN_TIME = 30;            // seconds
const ZEN_MULT = 2;             // score multiplier in zen
// --- coins & power-ups ---
const POINTS_PER_COIN = 25;     // every N points earned = 1 coin (score is never spent)
const FREEZE_TIME = 8;          // seconds without patience loss
const JAM_GRACE = 5;            // seconds to use "Limpar" when the plate jams
// --- special customers ---
const SPECIAL_FROM_LEVEL = 2;
const LIVES = 3;
const RAINBOW = -1;
const RAINBOW_CHANCE = 0.008;   // per new belt sushi (outfits multiply by 2, 3, 4)
const RAINBOW_PIECES = 4;
const GOLD = 100;               // golden sushi = kind + GOLD
const GOLD_CHANCE = 0.025;
const GOLD_COINS = 5;
const base = (t: number): number => (t >= GOLD ? t - GOLD : t);
const KINDS = {
  normal:   { tag: '',            mult: 1,   patience: 1,    coins: 0 },
  vip:      { tag: '⭐ VIP',       mult: 3,   patience: 1,    coins: 3 },
  rush:     { tag: '⚡ Apressado', mult: 2,   patience: 0.55, coins: 1 },
  picky:    { tag: '🧐 Exigente',  mult: 2.5, patience: 1.2,  coins: 2 },
} as const;
// --- layout / feel ---
const PLATE_W_FRAC = 0.6;       // plate diameter as fraction of table width ...
const PLATE_H_FRAC = 0.62;      // ... or table height (smaller wins)
const SLOT_SIZE = 0.2;          // slot diameter / plate diameter
const SLOT_RING = 0.37;         // slot ring radius / plate diameter
const WARN_SLOTS_LEFT = 2;      // plate counter turns red with this many spots left
const VIBRATE_MS = 8;
// =================================================================
const CORNERS = ['left:2%;top:2%', 'right:2%;top:2%', 'left:2%;bottom:2%', 'right:2%;bottom:2%'] as const;
// screen angle of each corner (TL, TR, BL, BR), same convention as the slot positions
const CORNER_ANGLES = [-3 * Math.PI / 4, -Math.PI / 4, 3 * Math.PI / 4, Math.PI / 4] as const;
const TAU = Math.PI * 2;

const rnd = (n: number): number => Math.floor(Math.random() * n);
const $ = <T extends HTMLElement = HTMLElement>(id: string): T => {
  const e = document.getElementById(id);
  if (!e) throw new Error(`#${id} missing`);
  return e as T;
};
const icon = (t: number): string => (t === RAINBOW ? `<img class="sp" src="${RAINBOW_IMG}" alt="">`
  : `<img class="sp${t >= GOLD ? ' gold' : ''}" src="${SUSHI[base(t)].img}" alt="">`);

type Kind = keyof typeof KINDS;
interface Customer { kind: Kind; look: number; items: { type: number; n: number }[]; dur: number; left: number }
type Slot = number | null;

export class Game {
  private belts: number[][] = Array.from({ length: NB }, () => []);
  private plate: Slot[] = Array(CAP).fill(null);
  private cust: (Customer | null)[] = [null, null, null, null];
  private cd = [...CUSTOMER_START_DELAYS];
  private score = 0; private lives = LIVES; private misses = 0; private startCoins = 0; private startStars = 0; private mood = 60; private secs = 0; private orders = 0; private level = 1; private served = 0; private need = FIRST_LEVEL_ORDERS;
  private K = 3; private zen = false; private zenT = 0; private frenzy = 0; private fz = 0;
  private over = true; private paused = false; private angle = 0; private srv = 0; private P = 0; private last = 0;

  private menu: number[] = []; private pool = 0; private freezeT = 0; private jam = 0; private swapping = false; private lastPut = 0; private fresh = -1;
  private faceT = [0, 0, 0, 0]; private chefT = 0; private chefExp: Expr = 'idle'; private clock = 0;

  private readonly tableEl = $('table');
  private readonly plateEl = $('plate');
  private readonly chefEl = document.createElement('div');
  private readonly slots: HTMLElement[] = [];
  private readonly custEls: HTMLElement[] = [];
  private readonly beltEls: HTMLElement[] = [];

  constructor() {
    applyTheme(); hydrateIcons(); applySettings();
    this.chefEl.id = 'chef';
    this.chefEl.innerHTML = avatar();
    this.plateEl.appendChild(this.chefEl);
    for (let i = 0; i < CAP; i++) {
      const d = document.createElement('div'); d.className = 'slot';
      this.plateEl.appendChild(d); this.slots.push(d);
    }
    CORNERS.forEach((pos, i) => {
      const d = document.createElement('div'); d.className = 'cust gone'; d.style.cssText = pos;
      d.innerHTML = `<div class="face"><img alt=""></div><div class="ord"></div><div class="bar"><i></i></div>`;
      this.tableEl.appendChild(d); this.custEls.push(d);
    });
    for (let i = 0; i < NB; i++) {
      const d = document.createElement('div'); d.className = 'belt';
      d.addEventListener('pointerdown', (e) => { e.preventDefault(); this.pop(i); });
      $('belts').appendChild(d); this.beltEls.push(d);
    }
    document.querySelectorAll<HTMLButtonElement>('#powers button').forEach((b) => {
      b.addEventListener('click', () => this.usePower(b.dataset.p as Power));
    });
    addEventListener('resize', () => this.layout());
    this.buildPause();
    this.layout();
    this.reset();
    this.over = true;
    this.lobby();
    requestAnimationFrame((t) => { this.last = t; this.loop(t); });
  }

  // ---------- setup ----------
  private layout(): void {
    const w = this.tableEl.clientWidth, h = this.tableEl.clientHeight;
    this.P = Math.min(w * PLATE_W_FRAC, h * PLATE_H_FRAC);
    this.plateEl.style.width = this.plateEl.style.height = `${this.P}px`;
    this.slots.forEach((s) => { s.style.width = s.style.height = `${this.P * SLOT_SIZE}px`; });
  }

  private lobby(): void {
    showLobby(() => this.start());
  }

  private buildPause(): void {
    const st = document.createElement('style');
    st.textContent = `#pausebtn{background:#0005;color:#fff;border:2px solid #fff6;border-radius:10px;font-size:16px;padding:2px 9px;line-height:1.3;flex-shrink:0}
#pauseov{position:absolute;inset:0;background:#000b;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;z-index:6;text-align:center}
#pauseov h1{margin:0 0 6px;font-size:40px}
#pauseov button{font-size:22px;font-weight:800;padding:14px 34px;border-radius:30px;border:0;background:var(--accent);color:#fff}
#helpov{position:absolute;inset:0;background:#000e;display:none;flex-direction:column;align-items:center;z-index:7;overflow-y:auto;padding:calc(env(safe-area-inset-top,0px) + 18px) 18px calc(env(safe-area-inset-bottom,0px) + 18px);box-sizing:border-box}\n#helpov h2{margin:0 0 8px;font-size:30px}\n#helpov ul{list-style:none;padding:0;margin:0 0 18px;text-align:left;font-size:16px;line-height:1.4;max-width:440px}\n#helpov li{margin:0 0 12px}\n#helpov b{color:#ffcc4d}\n#helpov button{font-size:20px;font-weight:800;padding:12px 34px;border-radius:30px;border:0;background:var(--accent);color:#fff;margin-top:auto}\n#pauseov button.sec{background:#fff3;font-size:18px;padding:10px 26px}
body.paused *{animation-play-state:paused !important}`;
    document.head.appendChild(st);
    const btn = document.createElement('button');
    btn.id = 'pausebtn'; btn.textContent = '⏸'; btn.setAttribute('aria-label', 'Pausar');
    btn.addEventListener('click', () => this.setPaused(true));
    document.querySelector('.hud')!.appendChild(btn);
    const ov = document.createElement('div');
    ov.id = 'pauseov';
    ov.innerHTML = '<h1>Pausado</h1><button id="resume">Continuar</button><button id="howto" class="sec">Como jogar</button><button id="restart" class="sec">Encerrar partida</button>';
    document.body.appendChild(ov);
    const help = document.createElement('div');
    help.id = 'helpov';
    help.innerHTML = `<h2>Como jogar</h2><ul>
<li>🎯 <b>Objetivo:</b> os clientes nos 4 cantos da mesa pedem sushi. Toque numa <b>esteira</b> para mandar o sushi da frente para o prato giratório (${CAP} lugares).</li>
<li>🔄 O sushi só sai do prato quando chega ao <b>lugar mais próximo do cliente</b> que o pediu — espere o prato girar até ele.</li>
<li>💥 <b>Fim de jogo:</b> acabar as vidas (a cada dois clientes que desistem, perde uma), o humor chegar a zero ou o prato travar.</li>\n<li>😊 <b>Humor:</b> sobe ao atender rápido; cai com desistências, demora e sushi que ninguém pediu.</li>\n<li>📈 <b>Níveis:</b> novos sushis entram a cada 3 níveis, os pedidos crescem e a paciência cai. A cada ${LIFE_EVERY} níveis você recupera uma vida.</li>
<li>🔥 <b>Frenzy:</b> cada pedido completo enche a barra laranja (${Math.ceil(1 / FRENZY_PER_ORDER)} pedidos). Cheia, começa o frenzy por ${FRENZY_TIME}s: pontos ×${FRENZY_MULT}, clientes sem pressa, pedidos de 1 peça e prato mais rápido.</li>
<li>🌸 <b>Bônus Zen:</b> depois de cada ${ZEN_EVERY}º nível, ${ZEN_TIME}s tranquilos: sem fim de jogo nem paciência, pontos ×${ZEN_MULT}. Se o prato encher, um sushi some sozinho.</li>
<li>🪙 <b>Moedas:</b> ${POINTS_PER_COIN} pontos = 1 moeda, guardadas para a loja.</li>\n<li>❄️🔁🧽 <b>Power-ups:</b> usa o estoque primeiro; sem estoque, compra na hora por mais caro. Limpar remove metade dos sushis do prato, ao acaso.</li>\n<li>🌈 <b>Arco-íris</b> (raro): atende até ${RAINBOW_PIECES} peças de qualquer pedido. ✨ <b>Dourado:</b> pontos ×3 e moedas extras.</li>\n</ul><button id="helpback">Voltar</button>`;
    document.body.appendChild(help);
    $('howto').onclick = () => { help.style.display = 'flex'; help.scrollTop = 0; };
    $('helpback').onclick = () => { help.style.display = 'none'; };
    $('resume').onclick = () => this.setPaused(false);
    $('restart').onclick = () => { this.setPaused(false); this.endGame('Partida encerrada'); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.setPaused(true); });
  }

  private setPaused(p: boolean): void {
    if (this.over || this.paused === p) return;
    duckMusic(p);
    this.paused = p;
    $('pauseov').style.display = p ? 'flex' : 'none';
    document.body.classList.toggle('paused', p);
  }

  private start(): void {
    this.chefEl.innerHTML = avatar();
    setMusic('game');
    this.reset();
    try {
      const standalone = matchMedia('(display-mode: standalone)').matches;
      if (!standalone && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined);
      }
      navigator.wakeLock?.request('screen').catch(() => undefined);
    } catch { /* optional niceties */ }
  }

  private reset(): void {
    this.belts = Array.from({ length: NB }, () => []);
    this.plate = Array(CAP).fill(null);
    this.cust = [null, null, null, null];
    this.cd = [...CUSTOMER_START_DELAYS];
    this.score = 0; this.over = false; this.secs = 0; this.orders = 0; this.misses = 0;
    this.startCoins = save.coins; this.startStars = save.stars;
    this.lives = LIVES + (has('life') ? 1 : 0);
    this.mood = 60 + (has('chef3') ? 15 : 0) + (has('hat1') ? 5 : 0); this.srv = 0;
    this.level = 1; this.served = 0; this.need = FIRST_LEVEL_ORDERS;
    this.zen = false; this.zenT = 0; this.frenzy = 0; this.fz = 0;
    document.body.className = '';
    this.pool = 0; this.freezeT = 0; this.jam = 0; this.swapping = false;
    this.menu = SUSHI.map((_, i) => i); // new unlock order every game
    for (let i = this.menu.length - 1; i > 0; i--) { const j = rnd(i + 1); [this.menu[i], this.menu[j]] = [this.menu[j], this.menu[i]]; }
    this.paused = false; $('pauseov').style.display = 'none';
    this.custEls.forEach((e) => e.classList.add('gone'));
    this.lvUI();
    this.belts.forEach((_, i) => { this.fillBelt(i); this.drawBelt(i); });
    this.drawPlate(); this.updScore(); this.updPowers(); this.bars();
    this.status();
  }

  // ---------- helpers ----------
  private mult(): number { return (this.frenzy > 0 ? FRENZY_MULT : 1) * (this.zen ? ZEN_MULT : 1); }
  private free(): number[] { const f: number[] = []; this.plate.forEach((t, i) => { if (t === null) f.push(i); }); return f; }
  private needed(): number[] { return this.cust.flatMap((c) => (c ? c.items.filter((o) => o.n > 0).map((o) => o.type) : [])); }
  /** Picks a sushi for the back of belt i, favouring kinds not already in that row or belt. */
  private gen(i: number): number {
    const belt = this.belts[i], depth = belt.length, last = depth ? base(belt[depth - 1]) : -2;
    const rare = has('fit3') ? 4 : has('fit2') ? 3 : has('fit1') ? 2 : 1;
    if (Math.random() < RAINBOW_CHANCE * rare) return RAINBOW;
    const gold = Math.random() < GOLD_CHANCE * (has('chef4') ? 2 : 1) ? GOLD : 0;
    const menu = this.menu.slice(0, this.K);
    const need = this.needed();
    const bias = this.frenzy > 0 ? BELT_BIAS_FRENZY : Math.max(0.12, BELT_BIAS - 0.01 * (this.level - 1));
    let pool = need.length && Math.random() < bias ? [...new Set(need)] : menu;
    const capped = (t: number): boolean => depth >= MAX_SAME_IN_ROW && belt.slice(-MAX_SAME_IN_ROW).every((x) => base(x) === t);
    pool = pool.filter((t) => !capped(t));
    if (!pool.length) pool = menu.filter((t) => !capped(t));
    const weights = pool.map((t) => {
      const inRow = this.belts.filter((b, j) => j !== i && base(b[depth] ?? -2) === t).length;
      const inBelt = belt.filter((x) => base(x) === t).length;
      return (t === last ? REPEAT_WEIGHT : 1) / (1 + 2 * inRow + inBelt) ** 2;
    });
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    return (pool.find((_, k) => (r -= weights[k]) <= 0) ?? pool[pool.length - 1]) + gold;
  }
  private fillBelt(i: number): void { while (this.belts[i].length < DEPTH) this.belts[i].push(this.gen(i)); }
  /** Keeps each ordered sushi near the front of some belt; it sits deeper as levels rise. */
  private guarantee(): void {
    const need = [...new Set(this.needed())];
    const reach = Math.min(DEPTH - 2, 2 + Math.floor((this.level - 1) / 8));
    for (const t of need) {
      if (this.belts.some((b) => b.slice(0, reach).some((x) => base(x) === t))) continue;
      const open = this.belts.map((_, i) => i).filter((i) => !need.includes(base(this.belts[i][reach - 1])) && this.belts[i][reach - 1] !== RAINBOW);
      if (!open.length) continue;
      const i = open[rnd(open.length)];
      this.belts[i][reach - 1] = t; this.drawBelt(i);
    }
  }

  // ---------- coins & power-ups ----------
  private earn(n: number): void {
    const bonus = 1 + (has('chef1') ? 0.1 : 0) + (has('hat3') ? 0.15 : 0);
    const whole = Math.floor(n * bonus + Math.random());
    save.coins += whole; save.earned += whole; persist();
  }
  private addScore(points: number): void {
    const p = Math.round(points);
    this.score += p; this.pool += p;
    const n = Math.floor(this.pool / POINTS_PER_COIN);
    this.pool %= POINTS_PER_COIN;
    if (n) this.earn(n);
  }
  private feel(delta: number): void {
    this.mood = Math.max(0, Math.min(100, this.mood + delta));
    this.status();
    if (this.mood <= 0 && !this.zen) this.endGame('A casa perdeu o humor!');
  }
  private status(): void {
    $('lives').innerHTML = ic('heart').repeat(Math.max(0, this.lives - this.misses)) + (this.misses && this.lives > 0 ? ic('broken') : '');
    $('mood').style.width = `${this.mood}%`;
  }
  private can(p: Power): boolean { return save.stock[p] > 0 || save.coins >= POWERS[p].live; }
  private pay(p: Power): void {
    if (save.stock[p] > 0) save.stock[p]--; else save.coins -= POWERS[p].live;
    persist();
  }
  private updPowers(): void {
    $('coins').textContent = String(save.coins);
    document.querySelectorAll<HTMLButtonElement>('#powers button').forEach((b) => {
      const p = b.dataset.p as Power;
      b.querySelector('small')!.textContent = save.stock[p] > 0 ? `×${save.stock[p]}` : `🪙 ${POWERS[p].live}`;
      b.disabled = !this.can(p);
      b.classList.toggle('armed', p === 'swap' && this.swapping);
      b.classList.toggle('urgent', p === 'clean' && this.jam > 0);
    });
  }
  private usePower(p: Power): void {
    if (this.over || this.paused || !this.can(p)) return;
    if (p === 'swap') { this.swapping = !this.swapping; if (this.swapping) this.banner('Toque na esteira'); }
    else if (p === 'freeze') {
      if (this.freezeT > 0) return;
      this.pay(p); this.freezeT = FREEZE_TIME + (has('cold') ? 4 : 0);
      document.body.classList.add('frozen'); sfx('freeze'); this.banner('❄️ Congelado');
    } else {
      const full = this.plate.map((t, i) => (t !== null ? i : -1)).filter((i) => i >= 0);
      if (!full.length) { this.banner('Prato já está vazio'); return; }
      this.pay(p);
      for (let k = Math.ceil(full.length / 2); k > 0; k--) this.plate[full.splice(rnd(full.length), 1)[0]] = null;
      this.jam = 0; sfx('clean'); this.drawPlate();
    }
    this.updPowers();
  }
  private swapBelt(i: number): void {
    this.swapping = false; this.pay('swap'); sfx('swap');
    const need = [...new Set(this.needed())];
    const missing = need.filter((t) => !this.belts.some((b, j) => j !== i && base(b[0]) === t));
    this.belts[i] = missing.length ? [missing[rnd(missing.length)]] : [];
    this.fillBelt(i); this.drawBelt(i); this.guarantee(); this.updPowers();
  }

  // ---------- drawing ----------
  private drawBelt(i: number): void {
    this.beltEls[i].innerHTML = this.belts[i]
      .map((t) => `<div class="tile${t >= GOLD ? ' golden' : ''}" style="background:${t === RAINBOW ? '#fff' : SUSHI[base(t)].color}">${icon(t)}<small>${t === RAINBOW ? 'Arco-íris' : SUSHI[base(t)].name}</small></div>`).join('');
  }
  private drawPlate(): void {
    this.slots.forEach((s, i) => {
      const t = this.plate[i];
      s.classList.toggle('full', t !== null);
      const html = t !== null ? icon(t) : '';
      if (s.dataset.k !== html) { s.dataset.k = html; s.innerHTML = html; }
      if (i === this.fresh && t !== null) { s.classList.remove('plop'); void s.offsetWidth; s.classList.add('plop'); this.fresh = -1; }
    });
    const n = CAP - this.free().length;
    const cap = $('cap'); cap.textContent = `${n}/${CAP}`; cap.style.color = n >= CAP - WARN_SLOTS_LEFT ? '#ff6b5e' : '';
  }
  private drawCust(i: number): void {
    const c = this.cust[i]; if (!c) return;
    const tag = KINDS[c.kind].tag;
    this.custEls[i].querySelector('.ord')!.innerHTML = (tag ? `<em>${tag}</em>` : '')
      + c.items.filter((o) => o.n > 0).map((o) => `${icon(o.type)} ×${o.n}`).join(' ');
  }
  private updScore(): void { $('sc').textContent = String(this.score); }
  private bars(): void {
    $('lvb').style.width = `${(this.zen ? this.zenT / ZEN_TIME : this.served / this.need) * 100}%`;
    $('fzb').style.width = `${(this.frenzy > 0 ? this.frenzy / FRENZY_TIME : this.fz) * 100}%`;
  }
  private banner(t: string): void {
    const b = $('ban'); b.textContent = t; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  }

  // ---------- rules ----------
  private lvUI(): void { $('lv').textContent = String(this.level); this.K = Math.min(SUSHI.length, SUSHI_TYPES_START + Math.floor((this.level - 1) / 3)); }

  private pickKind(): Kind {
    if (this.level < SPECIAL_FROM_LEVEL || this.frenzy > 0 || this.zen || Math.random() >= Math.min(0.45, 0.1 + 0.01 * this.level)) return 'normal';
    const w = { vip: save.stars - 0.7, picky: (save.stars - 1) * 0.8 + 0.3, rush: 5.3 - save.stars };
    let r = Math.random() * (w.vip + w.picky + w.rush);
    return (['vip', 'picky', 'rush'] as const).find((k) => (r -= w[k]) <= 0) ?? 'rush';
  }
  private spawn(i: number): void {
    const kind = this.pickKind();
    const frenzy = this.frenzy > 0;
    const max = this.level >= 25 ? 4 : this.level >= 6 ? 3 : 2;
    const n = frenzy ? 1 : 1 + rnd(max);
    const perk = 1 + (has('chef2') ? 0.08 : 0) + (has('hat2') ? 0.05 : 0);
    const wait = this.level <= 20 ? PATIENCE_START - (this.level - 1) * PATIENCE_PER_LEVEL
      : Math.max(PATIENCE_MIN, 23 - (this.level - 20) * 0.08);
    const dur = Math.max(RUSH_MIN, wait * KINDS[kind].patience) * perk;
    const a = rnd(this.K);
    const items = [{ type: this.menu[a], n }];
    const mixed = !frenzy && (kind === 'picky' || Math.random() < Math.min(0.5, 0.04 * (this.level - 2)));
    if (mixed) {
      const kinds = kind === 'picky' && this.level >= 30 ? 3 : 2;
      items[0].n = Math.min(n, 2);
      for (let k = 1; k < kinds; k++) items.push({ type: this.menu[(a + k) % this.K], n: 1 + rnd(this.level >= 25 ? 2 : 1) });
    }
    this.cust[i] = { kind, look: rnd(4), items, dur, left: dur };
    this.custEls[i].classList.remove('gone', 'vip', 'rush', 'picky');
    if (kind !== 'normal') this.custEls[i].classList.add(kind);
    this.drawCust(i); this.guarantee(); this.tick(0);
  }

  private put(t: number): boolean {
    if (this.zen && !this.free().length) this.plate[rnd(CAP)] = null;
    const f = this.free(); if (!f.length) return false;
    // stack style: an empty plate starts at the southmost spot, then spots follow the spin direction
    let slot = f.length === CAP ? this.slotAt(Math.PI / 2) : (this.lastPut + 1) % CAP;
    while (this.plate[slot] !== null) slot = (slot + 1) % CAP;
    this.lastPut = slot;
    this.plate[slot] = t; this.fresh = slot; sfx('plop'); this.drawPlate(); return true;
  }

  private pop(i: number): void {
    if (this.over || this.paused || !this.belts[i].length) return;
    sfx('tap');
    if (this.swapping) { this.swapBelt(i); return; }
    const t = this.belts[i][0];
    if (t === RAINBOW) this.rainbow();
    else {
      if (!this.put(t)) { this.fullPlate(); return; }
      if (!this.zen && !this.needed().includes(base(t))) this.feel(-2);
    }
    if (this.over) return;
    this.belts[i].shift(); this.fillBelt(i); this.drawBelt(i); this.guarantee();
    navigator.vibrate?.(VIBRATE_MS);
    this.checkOver();
  }

  /** Index of the plate slot currently closest to a customer's corner. */
  private slotFor(corner: number): number { return this.slotAt(CORNER_ANGLES[corner]); }
  /** Index of the plate slot currently closest to a screen angle. */
  private slotAt(target: number): number {
    let best = 0, bd = Infinity;
    for (let i = 0; i < CAP; i++) {
      const a = this.angle + (i * TAU) / CAP;
      const d = Math.abs((((a - target + Math.PI) % TAU) + TAU) % TAU - Math.PI);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }

  /** A ghost of the sushi flies toward the customer and fades out. */
  private eat(s: number, t: number, corner: number): void {
    if (save.settings.reduceMotion) return;
    const g = document.createElement('div'); g.className = 'ghost';
    g.style.left = this.slots[s].style.left; g.style.top = this.slots[s].style.top;
    g.style.width = g.style.height = this.slots[s].style.width;
    g.style.setProperty('--dx', `${Math.cos(CORNER_ANGLES[corner]) * this.P * 0.4}px`);
    g.style.setProperty('--dy', `${Math.sin(CORNER_ANGLES[corner]) * this.P * 0.4}px`);
    g.innerHTML = icon(t); this.plateEl.appendChild(g);
    g.addEventListener('animationend', () => g.remove());
  }
  /** Sprite animation: 2-frame idle plus happy/angry faces. */
  private tick(dt: number): void {
    this.clock += dt;
    const fr = Math.floor(this.clock * 2) % 2;
    const set = (el: HTMLImageElement | null, src: string): void => { if (el && el.getAttribute('src') !== src) el.src = src; };
    for (let i = 0; i < 4; i++) {
      const c = this.cust[i]; if (!c) continue;
      this.faceT[i] -= dt;
      const expr: Expr = this.faceT[i] > 0 ? 'happy' : c.left / c.dur < 0.3 ? 'angry' : 'idle';
      set(this.custEls[i].querySelector('img'), portrait({ look: c.look, kind: c.kind }, expr, fr));
    }
    this.chefT -= dt;
    set(this.chefEl.querySelector('img'), portrait({ chef: save.chef, hat: save.hat, fit: save.outfit }, this.chefT > 0 ? this.chefExp : 'idle', fr));
  }

  private serveStep(): void {
    let any = false;
    for (let i = 0; i < 4; i++) {
      const c = this.cust[i]; if (!c) continue;
      const s = this.slotFor(i);
      const t = this.plate[s];
      if (t === null) continue;
      const item = c.items.find((o) => o.n > 0 && o.type === base(t));
      if (!item) continue; // sushi only leaves when it reaches its customer
      this.plate[s] = null; any = true;
      this.eat(s, t, i);
      this.chefEl.classList.remove('cheer'); void this.chefEl.offsetWidth; this.chefEl.classList.add('cheer');
      this.deliver(i, item, t >= GOLD);
    }
    if (any) { this.drawPlate(); this.updScore(); this.updPowers(); }
    this.checkOver();
  }

  private deliver(i: number, item: { n: number }, golden: boolean): void {
    const c = this.cust[i]!, k = KINDS[c.kind];
    item.n--;
    sfx(golden ? 'gold' : 'serve');
    this.faceT[i] = 0.8; this.chefExp = 'happy'; this.chefT = 0.6;
    this.addScore(POINTS_PER_PIECE * this.mult() * k.mult * (golden ? 3 : 1));
    if (golden) { save.goldens++; this.earn(GOLD_COINS); }
    if (c.items.some((o) => o.n > 0)) { this.drawCust(i); return; }
    const speed = c.left / c.dur;
    this.addScore((ORDER_BONUS_BASE + Math.round(speed * ORDER_BONUS_SPEED)) * this.mult() * k.mult);
    if (k.coins) this.earn(k.coins);
    this.cust[i] = null; this.custEls[i].classList.add('gone');
    this.cd[i] = this.frenzy > 0 ? FRENZY_RESPAWN_DELAY : RESPAWN_DELAY;
    this.orders++; save.served++; sfx('done');
    this.feel(speed > 0.6 ? 6 : speed < 0.3 ? -4 : 2);
    this.orderDone();
  }
  private rainbow(): void {
    save.rainbows++; sfx('rainbow'); this.banner('🌈 Arco-íris!');
    for (let k = 0; k < RAINBOW_PIECES; k++) {
      const i = this.cust.map((c, j) => (c ? j : -1)).filter((j) => j >= 0)
        .sort((a, b) => this.cust[a]!.left - this.cust[b]!.left)[0];
      if (i === undefined) break;
      this.deliver(i, this.cust[i]!.items.find((o) => o.n > 0)!, false);
    }
    this.updScore(); this.updPowers();
  }
  private orderDone(): void {
    if (this.frenzy <= 0 && !this.zen) {
      this.fz += FRENZY_PER_ORDER;
      if (this.fz >= 1) { this.fz = 0; this.frenzy = FRENZY_TIME; document.body.classList.add('fz'); this.banner('FRENZY! x3'); }
    }
    if (this.zen) return;
    if (++this.served >= this.need) { if (this.level % ZEN_EVERY === 0) this.startZen(); else this.nextLevel(); }
  }
  private nextLevel(): void {
    const old = this.K; this.level++; this.served = 0; this.need = ORDERS_BASE + Math.min(2, Math.floor(this.level / 25)); this.lvUI();
    sfx('level');
    if (this.level % LIFE_EVERY === 0) {
      this.lives = Math.min(LIVES + (has('life') ? 1 : 0), this.lives + 1);
      this.feel(20);
    }
    this.banner(`Nível ${this.level}` + (this.K > old ? ' · novo sushi!' : ''));
  }
  private startZen(): void { this.zen = true; this.zenT = ZEN_TIME; document.body.classList.add('zen'); this.banner('Bônus Zen 🌸'); }
  private endZen(): void { this.zen = false; document.body.classList.remove('zen'); this.nextLevel(); }

  private jammed(): boolean {
    const need = this.needed();
    return !this.zen && !this.free().length && !this.plate.some((t) => t !== null && need.includes(base(t)));
  }
  /** Game over, unless the player can still clean the plate. */
  private fullPlate(): void {
    if (!this.can('clean')) this.endGame('Prato cheio!');
    else this.banner('Limpe o prato!');
  }
  private checkOver(): void {
    if (this.jammed() && !this.can('clean')) this.endGame('Prato cheio!');
  }
  private endGame(reason: string): void {
    if (this.over) return;
    this.over = true; this.paused = false; document.body.className = ''; applySettings(); buzz(150);
    setMusic('off'); sfx('over');
    window.setTimeout(() => { if (this.over) setMusic('lobby'); }, 1900);
    const record = this.score > save.best;
    const perf = Math.max(1, Math.min(5, 1 + (this.level - 1) * 0.45 + this.mood / 100));
    save.stars = Math.round((save.stars * 0.7 + perf * 0.3) * 100) / 100;
    save.plays++; save.best = Math.max(save.best, this.score);
    save.longest = Math.max(save.longest, this.secs); save.maxLevel = Math.max(save.maxLevel, this.level);
    save.runs = [...save.runs, { date: Date.now(), score: this.score, level: this.level, secs: this.secs, served: this.orders, stars: save.stars }].slice(-30);
    const got = award(); persist();
    showResult({
      reason, record, unlocked: got, level: this.level, secs: this.secs, score: this.score, served: this.orders,
      coins: save.coins - this.startCoins, stars: save.stars, starsDelta: save.stars - this.startStars,
    }, () => this.start());
  }

  // ---------- loop ----------
  private update(dt: number): void {
    this.secs += dt; this.tick(dt);
    setMusic(this.zen ? 'zen' : 'game');
    if (!this.zen) setBpm((112 + Math.min(this.level, 30) * 1.4) * (this.frenzy > 0 ? 1.2 : 1));
    this.angle += dt * (this.frenzy > 0 ? SPIN_FRENZY : SPIN) * (1 + Math.min(0.5, this.level * 0.006)); // faster plate = quicker service
    if (this.frenzy > 0) { this.frenzy -= dt; if (this.frenzy <= 0) document.body.classList.remove('fz'); }
    if (this.freezeT > 0) { this.freezeT -= dt; if (this.freezeT <= 0) document.body.classList.remove('frozen'); }
    if (this.jammed()) {
      if (!this.jam) this.banner('Limpe o prato!');
      this.jam += dt; this.updPowers();
      if (this.jam >= JAM_GRACE + (has('grace') ? 3 : 0) || !this.can('clean')) this.endGame('Prato cheio!');
    } else if (this.jam) { this.jam = 0; this.updPowers(); }
    if (this.zen) { this.zenT -= dt; if (this.zenT <= 0) this.endZen(); }
    this.bars();
    for (let i = 0; i < 4; i++) {
      const c = this.cust[i];
      if (c) {
        if (!this.zen && this.frenzy <= 0 && this.freezeT <= 0) c.left -= dt;
        const b = this.custEls[i].querySelector<HTMLElement>('.bar i')!;
        b.style.width = `${Math.max(0, (c.left / c.dur) * 100)}%`;
        b.style.background = c.left / c.dur < PATIENCE_WARN_FRAC ? '#ff6b5e' : '#7bd66a';
        if (c.left <= 0) { // storms off, leaves a stray dish
          this.cust[i] = null; this.custEls[i].classList.add('gone'); this.cd[i] = STRAY_RESPAWN_DELAY;
          this.chefExp = 'angry'; this.chefT = 1.2; buzz(70); sfx('miss');
          if (!this.zen) {
            if (++this.misses >= 2) { this.misses = 0; this.lives--; } // one life per two lost customers
            this.feel(-9);
            if (this.lives <= 0) this.endGame('Sem vidas!');
          }
          if (this.over) return;
          if (!this.put(this.menu[rnd(this.K)])) this.fullPlate();
        }
      } else if ((this.cd[i] -= dt) <= 0) this.spawn(i);
    }
    if ((this.srv -= dt) <= 0) { this.srv = SERVE_INTERVAL; this.serveStep(); }
  }
  private render(): void {
    const r = this.P * SLOT_RING, cx = this.P / 2;
    this.slots.forEach((s, i) => {
      const a = this.angle + (i * Math.PI * 2) / CAP;
      s.style.left = `${cx + Math.cos(a) * r}px`; s.style.top = `${cx + Math.sin(a) * r}px`;
    });
  }
  private loop = (ts: number): void => {
    const dt = Math.min((ts - this.last) / 1000, 0.1); this.last = ts;
    if (!this.over && !this.paused) this.update(dt);
    this.render();
    requestAnimationFrame(this.loop);
  };
}