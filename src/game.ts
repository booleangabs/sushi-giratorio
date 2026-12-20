import { SUSHI, RAINBOW_IMG } from './assets';
import { duckMusic, setBpm, setMusic, sfx } from './audio';
import { applyTheme, hydrateIcons, ic, portrait, propSprite, type Expr } from './pixel';
import { POWERS, type Power, applySettings, avatar, award, buzz, has, nameLine, persist, save, spend } from './save';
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
const WASABI = 200;             // wasabi trap sushi = kind + WASABI
// levels where each new mechanic or customer type starts to appear
const UNLOCK = { tips: 3, influencer: 3, kid: 3, grandma: 4, luck: 5, wasabi: 6, tourist: 6, soy: 8, group: 8, ninja: 9, critic: 10, thief: 12, inspector: 12, dark: 15, reverse: 20 } as const;
const HELP_EVERY = { helper1: 25, helper2: 20, helper3: 35, helper4: 18 } as const;
const RAINBOW = -1;
const RAINBOW_CHANCE = 0.008;   // per new belt sushi (outfits multiply by 2, 3, 4)
const RAINBOW_PIECES = 4;
const GOLD = 100;               // golden sushi = kind + GOLD
const GOLD_CHANCE = 0.025;
const GOLD_COINS = 5;
const isWas = (t: number): boolean => t >= WASABI;
const isGold = (t: number): boolean => t >= GOLD && t < WASABI;
const base = (t: number): number => (t >= WASABI ? t - WASABI : t >= GOLD ? t - GOLD : t);
const KINDS = {
  normal:   { tag: '',            mult: 1,   patience: 1,    coins: 0 },
  vip:      { tag: '⭐ VIP',       mult: 3,   patience: 1,    coins: 3 },
  rush:     { tag: '⚡ Apressado', mult: 2,   patience: 0.55, coins: 1 },
  picky:    { tag: '🧐 Exigente',  mult: 2.5, patience: 1.2,  coins: 2 },
  influencer: { tag: '📸 Influencer', mult: 2,   patience: 0.9,  coins: 1 },
  ninja:    { tag: '🥷 Ninja',      mult: 2.5, patience: 0.9,  coins: 2 },
  grandma:  { tag: '👵 Vovó',       mult: 1.5, patience: 1.8,  coins: 3 },
  kid:      { tag: '🧒 Criança',    mult: 1.2, patience: 0.85, coins: 1 },
  tourist:  { tag: '🧳 Turista',    mult: 1.5, patience: 1.1,  coins: 1 },
  inspector: { tag: '📋 Fiscal',    mult: 2,   patience: 1.1,  coins: 2 },
  critic:   { tag: '🎩 Crítico',    mult: 6,   patience: 1.4,  coins: 15 },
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
  : `<img class="sp${isGold(t) ? ' gold' : isWas(t) ? ' was' : ''}" src="${SUSHI[base(t)].img}" alt="">`);

const LINES: Record<string, string[]> = {
  start: ['Bora abrir o rodízio!', 'Hoje o salmão tá nadando a nosso favor.', 'Avental no lugar, humor no talo.', 'Respira fundo e bora de sushi!'],
  streak: ['Tá voando, chef! Nem o wasabi te alcança.', 'Isso é que é sushi-cesso!', 'Tá pegando fogo, bicho!', 'Mandou bem demais, hein!'],
  miss: ['Eita! Cliente saiu de barriga vazia.', 'Ih, deu ruim... foi mal, foi mal!', 'Esse não volta mais. E levou uma estrelinha.', 'Nem o shoyu salva essa.'],
  full: ['Prato cheio! Aqui não é prato feito, não!', 'Respira, que o prato tá lotado.', 'Tá mais cheio que rodízio de domingo.'],
  frenzy: ['Frenesi! Segura o rolê!', 'Sextou, e com sushi!', 'É hora do show, porque o sushi é show!'],
  rainbow: ['Arco-íris! Achei o pote de ouro... com salmão.', 'Sushi místico detectado.'],
  gold: ['Ouro! Vale mais que rodízio de domingo.', 'Brilhou, brilhou!'],
  level: ['Nível novo, dor de cabeça nova.', 'Cuidado: o chão tá molhado de shoyu.', 'Subimos! O salmão agradece.'],
  idle: ['Dica: sushi que ninguém pediu entope o prato.', 'Fun fact: o tako, o polvo, tem três corações.', 'Quem não tem temaki, caça com nigiri.', 'Cliente com fome é pior que fila de banco.', 'Esse salmão nada contra a corrente, e eu também.'],
  wasabi: ['Wasabi! Arde no humor quando ninguém pediu.', 'Ai, ai, ai... era wasabi!', 'Ardeu! Quem mandou confiar em verdinho?'],
  thief: ['Gato ladrão! Pega! Pega!', 'Esse gato é malandro, hein.'],
  helper: ['Valeu pela mão, parceiro!', 'Equipe boa é equipe que serve!'],
  viral: ['Viralizou! Dessa vez a fama é boa.', 'Esse post vale ouro (e uns seguidores).'],
  tourist: ['Turista mudou de ideia. Clássico.', 'Mudou o pedido, mudou o plano.'],
  group: ['Mesa farta, bônus garantido!', 'Dois pratos, um sorriso.'],
  critic: ['O crítico gostou! Vou emoldurar essa resenha.', 'Cinco estrelas! Minha mãe vai amar.'],
  criticFail: ['O crítico foi embora... a resenha vai doer.', 'Já vejo o título: "Giratório demais".'],
  lucky: ['Gato da sorte! Moedas em dobro!', 'Hoje o gatinho acordou generoso.'],
};
const TUT: Record<string, string> = {
  tips: 'Gorjeta! Toque nas moedas antes que sumam.',
  influencer: 'Influencer! Servido rápido, ele viraliza a nosso favor. Se demorar... cancelam a gente.',
  ninja: 'Um ninja! O pedido só aparece quando ele estiver quase sem paciência.',
  grandma: 'Vovó pede muito, espera bastante e dá boa gorjeta.',
  kid: 'Criança: pedido pequeno e pressa grande.',
  tourist: 'Turista muda de ideia uma vez. Fique de olho no pedido!',
  inspector: 'Fiscal! Prato quase cheio desagrada ele.',
  critic: 'O CRÍTICO! Três pratos num pedido só. Dá certo, vem a fama. Dá errado... respira.',
  wasabi: 'Cuidado: wasabi disfarçado! Se ninguém pediu, arde no humor.',
  luck: 'Gato da sorte acenando: moedas em dobro por um tempo!',
  soy: 'Derramou shoyu! Toque várias vezes na esteira para limpar.',
  thief: 'Gato ladrão! Toque nele antes que leve um prato.',
  dark: 'Apagão! Confie na memória (e no nome dos pratos).',
  reverse: 'O prato girou ao contrário! A fila anda... pro outro lado.',
  group: 'Mesa compartilhada: terminando os dois pedidos, vem bônus.',
};

type Kind = keyof typeof KINDS;
interface Customer {
  kind: Kind; look: number; items: { type: number; n: number }[]; dur: number; left: number;
  rev?: boolean; changed?: boolean; group?: number; bad?: boolean;
}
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
  private startLevel = 1; private golds = 0; private powers = 0; private pmask = 0; private lost = 0; private earnedRun = 0; private shownSec = -1;
  private faceT = [0, 0, 0, 0]; private chefT = 0; private chefExp: Expr = 'idle'; private clock = 0;
  private dir = 1; private evCd = 40; private luckT = 0; private darkT = 0; private soy = -1; private soyHits = 0; private soyT = 0;
  private thiefT = 0; private thiefSlot = -1; private revCd = 25; private helpT = 20; private gid = 0; private evKey = '';
  private groups = new Map<number, { n: number; done: number }>();
  private criticPending = false; private bubCd = 0; private lastLine = ''; private idleT = 20; private streak = 0; private tips = 0; private taps = 0; private warnedFull = 0;
  private readonly bubEl = document.createElement('div');
  private readonly crewEl = document.createElement('div');
  private readonly catEl = document.createElement('div');
  private readonly evEl = document.createElement('div');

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
    this.chefEl.addEventListener('pointerdown', () => this.chefTap());
    this.catEl.id = 'thief'; this.catEl.innerHTML = `<img src="${propSprite('pet3')}" alt="">`;
    this.catEl.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.shoo(); });
    this.plateEl.appendChild(this.catEl);
    this.bubEl.id = 'bub'; this.crewEl.className = 'crew'; this.evEl.id = 'evt';
    this.tableEl.append(this.bubEl, this.crewEl, this.evEl);
    for (let i = 0; i < CAP; i++) {
      const d = document.createElement('div'); d.className = 'slot';
      this.plateEl.appendChild(d); this.slots.push(d);
    }
    CORNERS.forEach((pos) => {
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
    this.catEl.style.width = this.catEl.style.height = `${this.P * 0.26}px`;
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
<li>💥 <b>Fim de jogo:</b> acabar as vidas (a cada dois clientes que desistem, perde uma), o humor chegar a zero ou o prato travar.</li>\n<li>😊 <b>Humor:</b> sobe ao atender rápido; cai com desistências, demora e sushi que ninguém pediu.</li>\n<li>📈 <b>Níveis:</b> novos sushis entram a cada 3 níveis, os pedidos crescem e a paciência cai. A cada ${LIFE_EVERY} níveis você recupera uma vida. Ao recomeçar, você parte da metade do último nível.</li>
<li>🔥 <b>Frenzy:</b> cada pedido completo enche a barra laranja (${Math.ceil(1 / FRENZY_PER_ORDER)} pedidos). Cheia, começa o frenzy por ${FRENZY_TIME}s: pontos ×${FRENZY_MULT}, clientes sem pressa, pedidos de 1 peça e prato mais rápido.</li>
<li>🌸 <b>Bônus Zen:</b> depois de cada ${ZEN_EVERY}º nível, ${ZEN_TIME}s tranquilos: sem fim de jogo nem paciência, pontos ×${ZEN_MULT}. Se o prato encher, um sushi some sozinho.</li>
<li>🪙 <b>Moedas:</b> ${POINTS_PER_COIN} pontos = 1 moeda, guardadas para a loja.</li>\n<li>❄️🔁🧽 <b>Power-ups:</b> usa o estoque primeiro; sem estoque, compra na hora por mais caro. Limpar remove metade dos sushis do prato, ao acaso.</li>\n<li>🐱 <b>Eventos:</b> gato da sorte (moedas ×2), shoyu derramado (toque na esteira para limpar), gato ladrão (toque nele), apagão. Fique de olho em wasabi disfarçado e em clientes diferentes.</li>\n<li>🌈 <b>Arco-íris</b> (raro): atende até ${RAINBOW_PIECES} peças de qualquer pedido. ✨ <b>Dourado:</b> pontos ×3 e moedas extras.</li>\n</ul><button id="helpback">Voltar</button>`;
    document.body.appendChild(help);
    $('howto').onclick = () => { help.style.display = 'flex'; help.scrollTop = 0; };
    $('helpback').onclick = () => { help.style.display = 'none'; };
    $('resume').onclick = () => this.setPaused(false);
    $('restart').onclick = () => { this.setPaused(false); save.quits++; this.endGame('Partida encerrada'); };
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
    this.levelOverlay(this.level, this.startLevel > 1 ? 'Recomeço na metade do último nível' : '');
    const nl = nameLine(save.name);
    if (nl) { this.sayText(nl, 4); this.egg('name'); } else this.say('start');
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
    this.startLevel = Math.max(1, Math.floor(save.lastLevel * 0.5)); // restarts at half of the last final level
    this.level = this.startLevel; this.served = 0; this.need = FIRST_LEVEL_ORDERS;
    this.golds = 0; this.powers = 0; this.pmask = 0; this.lost = 0; this.earnedRun = 0; this.shownSec = -1;
    this.dir = 1; this.evCd = 40; this.luckT = 0; this.darkT = 0; this.soyT = 0; this.soyHits = 0; this.revCd = 25; this.helpT = 20; this.idleT = 20;
    this.streak = 0; this.tips = 0; this.taps = 0; this.bubCd = 4; this.warnedFull = 0; this.criticPending = false; this.groups.clear(); this.evKey = '';
    this.clearSoy(); this.hideCat(); this.evShow(''); this.refreshCrew();
    this.zen = false; this.zenT = 0; this.frenzy = 0; this.fz = 0;
    document.body.className = '';
    this.pool = 0; this.freezeT = 0; this.jam = 0; this.swapping = false;
    this.menu = SUSHI.map((_, i) => i); // new unlock order every game
    for (let i = this.menu.length - 1; i > 0; i--) { const j = rnd(i + 1); [this.menu[i], this.menu[j]] = [this.menu[j], this.menu[i]]; }
    this.paused = false; $('pauseov').style.display = 'none';
    this.custEls.forEach((e) => e.classList.add('gone'));
    this.lvUI(); $('lv').textContent = '0:00';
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
    const rare = (has('fit3') ? 4 : has('fit2') ? 3 : has('fit1') ? 2 : 1) * (has('chef5') ? 3 : 1) * (has('pet1') ? 1.3 : 1);
    if (Math.random() < Math.min(0.06, RAINBOW_CHANCE * rare)) return RAINBOW;
    const gold = Math.random() < GOLD_CHANCE * (has('chef5') ? 3 : has('chef4') ? 2 : 1) * (has('pet1') ? 1.3 : 1) ? GOLD : 0;
    const trap = !gold && this.level >= UNLOCK.wasabi && Math.random() < Math.min(0.08, 0.02 + 0.002 * this.level) ? WASABI : 0;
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
    return (pool.find((_, k) => (r -= weights[k]) <= 0) ?? pool[pool.length - 1]) + gold + trap;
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
    const bonus = 1 + (has('chef1') ? 0.1 : 0) + (has('hat3') ? 0.15 : 0) + (has('chef5') ? 0.3 : 0) + (save.mod ? 0.4 : 0);
    const whole = Math.floor(n * bonus * (this.luckT > 0 ? 2 : 1) + Math.random());
    save.coins += whole; save.earned += whole; this.earnedRun += whole; persist();
  }
  private addScore(points: number): void {
    const p = Math.round(points);
    this.score += p; this.pool += p;
    const n = Math.floor(this.pool / POINTS_PER_COIN);
    this.pool %= POINTS_PER_COIN;
    if (n) this.earn(n);
  }
  private feel(delta: number): void {
    if (delta < 0 && has('pet3')) delta *= 0.8;
    this.mood = Math.max(0, Math.min(100, this.mood + delta));
    this.status();
    if (this.mood <= 0 && !this.zen) this.endGame('A casa perdeu o humor!');
  }
  private status(): void {
    $('lives').innerHTML = ic('heart').repeat(Math.max(0, this.lives - this.misses)) + (this.misses && this.lives > 0 ? ic('broken') : '');
    $('mood').style.width = `${this.mood}%`;
  }
  private can(p: Power): boolean { return !save.mod && (save.stock[p] > 0 || save.coins >= POWERS[p].live); }
  private pay(p: Power): void {
    if (save.stock[p] > 0) save.stock[p]--; else spend(POWERS[p].live);
    save.pw[p]++; this.powers++; this.pmask |= { freeze: 1, swap: 2, clean: 4 }[p];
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
  private swapBelt(i: number, free = false): void {
    this.swapping = false; if (!free) this.pay('swap');
    sfx('swap'); if (this.soy === i) this.clearSoy();
    const need = [...new Set(this.needed())];
    const missing = need.filter((t) => !this.belts.some((b, j) => j !== i && base(b[0]) === t));
    this.belts[i] = missing.length ? [missing[rnd(missing.length)]] : [];
    this.fillBelt(i); this.drawBelt(i); this.guarantee(); this.updPowers();
  }

  // ---------- chef talk, tips, events, crew ----------
  private say(key: string, force = false): void {
    if (!save.settings.bubbles || (this.bubCd > 0 && !force)) return;
    const pool = LINES[key]; if (!pool) return;
    let line = pool[rnd(pool.length)];
    if (pool.length > 1 && line === this.lastLine) line = pool[(pool.indexOf(line) + 1) % pool.length];
    this.sayText(line, 3.4);
  }
  private sayText(text: string, secs: number): void {
    this.lastLine = text; this.bubCd = secs + 7;
    const b = this.bubEl; b.textContent = text; b.style.animationDuration = `${secs}s`;
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  }
  /** One-time explanation the first time a mechanic or customer type shows up. */
  private tut(id: string): void {
    if (save.seen.includes(id) || !TUT[id]) return;
    save.seen.push(id); persist(); this.sayText(TUT[id], 5);
  }
  private egg(id: string): void { if (!save.eggs.includes(id)) { save.eggs.push(id); persist(); } }
  private chefTap(): void {
    if (this.over || this.paused || ++this.taps !== 10) return;
    this.chefEl.classList.add('spin'); window.setTimeout(() => this.chefEl.classList.remove('spin'), 950);
    sfx('level'); this.sayText('Tonto de tanto girar! Cócegas, cócegas!', 3.5); this.egg('tickle');
  }
  private refreshCrew(): void {
    this.crewEl.innerHTML = (save.pet ? `<img class="pet" src="${propSprite(save.pet)}" alt="">` : '')
      + (save.helper ? `<img class="helper" src="${propSprite(save.helper)}" alt="">` : '')
      + `<span class="jar">${ic('coin')}<b id="jarn">${this.tips}</b></span>`;
  }
  private dropTip(i: number, n: number): void {
    const r = this.custEls[i].getBoundingClientRect(), t = this.tableEl.getBoundingClientRect();
    const d = document.createElement('div'); d.className = 'tip';
    d.innerHTML = `${ic('coin')}<b>+${n}</b>`;
    d.style.left = `${r.left - t.left + r.width / 2}px`; d.style.top = `${r.top - t.top + r.height / 2}px`;
    d.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this.collect(n); d.remove(); });
    d.addEventListener('animationend', () => d.remove());
    this.tableEl.appendChild(d); this.tut('tips');
  }
  private collect(n: number): void {
    this.earn(n); this.tips += n; save.tips += n; sfx('tip');
    const j = document.getElementById('jarn'); if (j) j.textContent = String(this.tips);
  }
  private evShow(html: string): void {
    if (html === this.evKey) return;
    this.evKey = html; this.evEl.innerHTML = html; this.evEl.style.display = html ? 'block' : 'none';
  }
  private eventsTick(dt: number): void {
    if (this.zen || this.frenzy > 0) return;
    if (this.level >= UNLOCK.reverse && (this.revCd -= dt) <= 0) {
      this.dir = -this.dir; this.revCd = 20 + rnd(16);
      this.banner('↺ Prato invertido!'); sfx('swap'); this.tut('reverse');
    }
    if (this.luckT > 0) this.luckT -= dt;
    if (this.darkT > 0) { this.darkT -= dt; if (this.darkT <= 0) document.body.classList.remove('dark'); }
    if (this.soy >= 0 && (this.soyT -= dt) <= 0) this.clearSoy();
    if (this.thiefSlot >= 0) {
      if (this.plate[this.thiefSlot] === null) this.hideCat();
      else if ((this.thiefT -= dt) <= 0) this.theft();
    }
    this.evShow(this.luckT > 0 ? `${ic('coin')} Gato da sorte ×2 · ${Math.ceil(this.luckT)}s` : this.darkT > 0 ? `Apagão · ${Math.ceil(this.darkT)}s` : '');
    if (this.luckT > 0 || this.darkT > 0 || this.soy >= 0 || this.thiefSlot >= 0) return;
    if ((this.evCd -= dt) <= 0) this.startEvent();
  }
  private startEvent(): void {
    this.evCd = Math.max(22, 55 - this.level * 1.2) * (0.7 + Math.random() * 0.6);
    const pool: string[] = [];
    if (this.level >= UNLOCK.luck) pool.push('luck');
    if (this.level >= UNLOCK.soy) pool.push('soy');
    if (this.level >= UNLOCK.thief && this.plate.some((t) => t !== null)) pool.push('thief');
    if (this.level >= UNLOCK.dark) pool.push('dark');
    if (!pool.length) return;
    const e = pool[rnd(pool.length)];
    if (e === 'luck') { this.luckT = 8; sfx('lucky'); this.tut('luck'); this.say('lucky', true); }
    else if (e === 'soy') {
      this.soy = rnd(NB); this.soyHits = 3; this.soyT = 14;
      this.beltEls[this.soy].classList.add('soy'); sfx('spill'); this.tut('soy');
    } else if (e === 'thief') {
      const full = this.plate.map((t, k) => (t !== null ? k : -1)).filter((k) => k >= 0);
      this.thiefSlot = full[rnd(full.length)]; this.thiefT = 3.5;
      this.catEl.style.display = 'block'; sfx('meow'); this.tut('thief');
    } else { this.darkT = 5; document.body.classList.add('dark'); sfx('spill'); this.tut('dark'); }
  }
  private wipe(): void {
    sfx('tap');
    if (--this.soyHits > 0) return;
    save.wipes++; sfx('clean'); this.clearSoy();
  }
  private clearSoy(): void {
    if (this.soy >= 0) this.beltEls[this.soy].classList.remove('soy');
    this.soy = -1;
  }
  private theft(): void {
    const s = this.thiefSlot; this.hideCat();
    if (this.plate[s] === null) return;
    this.plate[s] = null; this.drawPlate(); this.feel(-4); sfx('miss');
    this.banner('O gato levou um prato!'); this.say('thief', true);
  }
  private shoo(): void {
    if (this.thiefSlot < 0) return;
    save.shoos++; this.hideCat(); sfx('tip'); this.earn(1);
  }
  private hideCat(): void { this.thiefSlot = -1; this.catEl.style.display = 'none'; }
  private touristChange(i: number, c: Customer): void {
    c.changed = true;
    const o = c.items.find((x) => x.n > 0); if (!o) return;
    let t = this.menu[rnd(this.K)];
    if (t === o.type) t = this.menu[(this.menu.indexOf(t) + 1) % this.K];
    o.type = t; c.left = Math.min(c.dur, c.left + 4);
    this.drawCust(i); this.guarantee(); sfx('swap'); this.say('tourist', true);
  }
  /** The assistant chef does one small job on its own timer. */
  private assist(): void {
    const id = save.helper as keyof typeof HELP_EVERY;
    if (!(id in HELP_EVERY)) return;
    const live = this.cust.map((c, k) => (c ? k : -1)).filter((k) => k >= 0).sort((a, b) => this.cust[a]!.left - this.cust[b]!.left);
    let ok = false;
    if (id === 'helper1') {
      const c = live.length ? this.cust[live[0]]! : null, o = c?.items.find((x) => x.n > 0);
      if (o) { this.deliver(live[0], o, false); this.updScore(); ok = true; }
    } else if (id === 'helper2') {
      const need = this.needed();
      const junk = this.plate.map((t, k) => (t !== null && !need.includes(base(t)) ? k : -1)).filter((k) => k >= 0);
      if (junk.length) { this.plate[junk[rnd(junk.length)]] = null; this.drawPlate(); ok = true; }
    } else if (id === 'helper3') {
      const need = this.needed(); let best = 0, low = 99;
      this.belts.forEach((b, k) => { const sc = b.slice(0, 2).filter((x) => need.includes(base(x))).length; if (sc < low) { low = sc; best = k; } });
      this.swapBelt(best, true); ok = true;
    } else if (live.length) {
      const c = this.cust[live[0]]!; c.left = Math.min(c.dur, c.left + 8); ok = true;
    }
    this.helpT = ok ? HELP_EVERY[id] : 4;
    if (!ok) return;
    sfx('tip'); this.say('helper');
    const el = this.crewEl.querySelector('.helper');
    if (el) { el.classList.remove('act'); void (el as HTMLElement).offsetWidth; el.classList.add('act'); }
  }
  private completeExtras(i: number, c: Customer, speed: number): void {
    save.kinds[c.kind] = (save.kinds[c.kind] ?? 0) + 1;
    if (++this.streak % 6 === 0) this.say('streak');
    if (c.kind === 'vip' && has('pet4')) this.earn(1);
    if (c.kind === 'influencer') {
      if (speed > 0.5) { this.feel(10); this.earn(2); this.say('viral', true); } else this.feel(-3);
    }
    if (c.kind === 'kid') { this.faceT[i] = 1.6; sfx('gold'); }
    if (c.kind === 'inspector' && !c.bad) { save.inspOk++; this.earn(4); this.feel(8); }
    if (c.kind === 'critic') { save.critics++; this.feel(25); this.say('critic', true); sfx('level'); }
    if (c.group !== undefined) {
      const g = this.groups.get(c.group);
      if (g && ++g.done >= g.n) {
        this.groups.delete(c.group); save.groups++;
        this.addScore(40 * this.mult()); this.earn(3); this.say('group', true); sfx('done');
      }
    }
    if (speed > 0.45 || c.kind === 'grandma') {
      const n = Math.round((1 + (speed > 0.75 ? 1 : 0) + (c.kind === 'grandma' ? 2 : 0) + (c.kind === 'vip' ? 1 : 0)) * (has('pet2') ? 1.5 : 1));
      this.dropTip(i, n);
    }
  }

  // ---------- drawing ----------
  private drawBelt(i: number): void {
    this.beltEls[i].innerHTML = this.belts[i]
      .map((t) => `<div class="tile${isGold(t) ? ' golden' : isWas(t) ? ' wasabi' : ''}" style="background:${t === RAINBOW ? '#fff' : SUSHI[base(t)].color}">${icon(t)}<small>${t === RAINBOW ? 'Arco-íris' : SUSHI[base(t)].name}</small></div>`).join('');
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
    const tag = KINDS[c.kind].tag + (c.group !== undefined ? ' 👥' : '');
    const list = c.kind === 'ninja' && !c.rev ? '<span class="qq">? ? ?</span>'
      : c.items.filter((o) => o.n > 0).map((o) => `${icon(o.type)} ×${o.n}`).join(' ');
    this.custEls[i].querySelector('.ord')!.innerHTML = (tag ? `<em>${tag}</em>` : '') + list;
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
  private lvUI(): void { this.K = Math.min(SUSHI.length, SUSHI_TYPES_START + Math.floor((this.level - 1) / 3)); }

  private pickKind(): Kind {
    if (this.criticPending && !this.cust.some((c) => c?.kind === 'critic')) { this.criticPending = false; return 'critic'; }
    if (this.level < SPECIAL_FROM_LEVEL || this.frenzy > 0 || this.zen) return 'normal';
    const extras = (['influencer', 'kid', 'grandma', 'tourist', 'ninja', 'inspector'] as const)
      .filter((k) => this.level >= UNLOCK[k] && !this.cust.some((c) => c?.kind === k));
    if (extras.length && Math.random() < Math.min(0.32, 0.08 + 0.015 * (this.level - 2))) return extras[rnd(extras.length)];
    if (Math.random() >= Math.min(0.45, 0.1 + 0.01 * this.level)) return 'normal';
    const w = { vip: (save.stars - 0.7) * (has('pet4') ? 1.5 : 1), picky: (save.stars - 1) * 0.8 + 0.3, rush: 5.3 - save.stars };
    let r = Math.random() * (w.vip + w.picky + w.rush);
    return (['vip', 'picky', 'rush'] as const).find((k) => (r -= w[k]) <= 0) ?? 'rush';
  }
  private spawn(i: number, group?: number): void {
    const kind: Kind = group === undefined ? this.pickKind() : 'normal';
    const frenzy = this.frenzy > 0;
    const max = this.level >= 25 ? 4 : this.level >= 6 ? 3 : 2;
    let n = frenzy ? 1 : 1 + rnd(max);
    if (kind === 'kid') n = 1; else if (kind === 'grandma') n = Math.min(5, n + 1);
    const perk = 1 + (has('chef2') ? 0.08 : 0) + (has('hat2') ? 0.05 : 0) + (has('pet3') ? 0.06 : 0);
    const wait = this.level <= 20 ? PATIENCE_START - (this.level - 1) * PATIENCE_PER_LEVEL
      : Math.max(PATIENCE_MIN, 23 - (this.level - 20) * 0.08);
    const dur = Math.max(RUSH_MIN, wait * KINDS[kind].patience) * perk * this.warmUp();
    const a = rnd(this.K);
    let items = [{ type: this.menu[a], n }];
    const mixed = !frenzy && kind !== 'kid' && kind !== 'critic' && (kind === 'picky' || Math.random() < Math.min(0.5, 0.04 * (this.level - 2)));
    if (mixed) {
      const kinds = kind === 'picky' && this.level >= 30 ? 3 : 2;
      items[0].n = Math.min(n, 2);
      for (let k = 1; k < kinds; k++) items.push({ type: this.menu[(a + k) % this.K], n: 1 + rnd(this.level >= 25 ? 2 : 1) });
    }
    if (kind === 'critic') { // three different dishes in one order
      const order = [...Array(this.K).keys()].sort(() => Math.random() - 0.5).slice(0, 3);
      items = order.map((k) => ({ type: this.menu[k], n: 1 }));
      sfx('critic');
    }
    this.cust[i] = { kind, look: rnd(4), items, dur, left: dur, group };
    this.custEls[i].classList.remove('gone', ...Object.keys(KINDS));
    if (kind !== 'normal') this.custEls[i].classList.add(kind);
    if (group === undefined && kind === 'normal' && this.level >= UNLOCK.group && !this.cust[i ^ 1] && Math.random() < 0.2) {
      const g = ++this.gid; this.groups.set(g, { n: 2, done: 0 });
      this.cust[i]!.group = g; this.spawn(i ^ 1, g); this.tut('group');
    }
    this.drawCust(i); this.guarantee(); this.tick(0);
    this.tut(kind);
  }

  private put(t: number): boolean {
    if (this.zen && !this.free().length) this.plate[rnd(CAP)] = null;
    const f = this.free(); if (!f.length) return false;
    // queue style: an empty plate starts at the southmost spot; each new dish lands right behind the previous one (against the spin)
    const step = this.dir > 0 ? CAP - 1 : 1; // behind the previous dish, whichever way the plate spins
    let slot = f.length === CAP ? this.slotAt(Math.PI / 2) : (this.lastPut + step) % CAP;
    while (this.plate[slot] !== null) slot = (slot + step) % CAP;
    this.lastPut = slot;
    this.plate[slot] = t; this.fresh = slot; sfx('plop'); this.drawPlate(); return true;
  }

  private pop(i: number): void {
    if (this.over || this.paused || !this.belts[i].length) return;
    sfx('tap');
    if (this.swapping) { this.swapBelt(i); return; }
    if (this.soy === i) { this.wipe(); return; }
    const t = this.belts[i][0];
    if (t === RAINBOW) this.rainbow();
    else {
      if (!this.put(t)) { this.fullPlate(); return; }
      const wanted = this.needed().includes(base(t));
      if (isWas(t) && !wanted) { save.wasabi++; this.tut('wasabi'); this.say('wasabi', true); sfx('miss'); this.feel(-10); }
      else if (!this.zen && !wanted) this.feel(-2);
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
      this.deliver(i, item, isGold(t));
    }
    if (any) { this.drawPlate(); this.updScore(); this.updPowers(); }
    this.checkOver();
  }

  private deliver(i: number, item: { n: number; type: number }, golden: boolean): void {
    const c = this.cust[i]!, k = KINDS[c.kind];
    item.n--; save.dex[item.type] = (save.dex[item.type] ?? 0) + 1;
    sfx(golden ? 'gold' : 'serve');
    this.faceT[i] = 0.8; this.chefExp = 'happy'; this.chefT = 0.6;
    this.addScore(POINTS_PER_PIECE * this.mult() * k.mult * (golden ? 3 : 1));
    if (golden) { save.goldens++; this.golds++; this.say('gold'); this.earn(GOLD_COINS); }
    if (c.items.some((o) => o.n > 0)) { this.drawCust(i); return; }
    const speed = c.left / c.dur;
    this.addScore((ORDER_BONUS_BASE + Math.round(speed * ORDER_BONUS_SPEED)) * this.mult() * k.mult);
    if (k.coins) this.earn(k.coins);
    this.completeExtras(i, c, speed);
    this.cust[i] = null; this.custEls[i].classList.add('gone');
    this.cd[i] = this.frenzy > 0 ? FRENZY_RESPAWN_DELAY : RESPAWN_DELAY;
    this.orders++; save.served++; sfx('done');
    this.feel(speed > 0.6 ? 6 : speed < 0.3 ? -4 : 2);
    this.orderDone();
  }
  private rainbow(): void {
    save.rainbows++; sfx('rainbow'); this.say('rainbow'); this.banner('🌈 Arco-íris!');
    let served = 0;
    for (let k = 0; k < RAINBOW_PIECES; k++) {
      const i = this.cust.map((c, j) => (c ? j : -1)).filter((j) => j >= 0)
        .sort((a, b) => this.cust[a]!.left - this.cust[b]!.left)[0];
      if (i === undefined) break;
      this.deliver(i, this.cust[i]!.items.find((o) => o.n > 0)!, false); served++;
    }
    if (!served) save.rainbowWasted++;
    if (served === RAINBOW_PIECES) save.rainbowFull++;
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
  private levelOverlay(n: number, sub: string): void {
    const el = $('lvlov');
    el.innerHTML = `<small>Nível</small><b>${n}</b>${sub ? `<em>${sub}</em>` : ''}`;
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  }
  /** A restarted run begins with extra patience that fades over its first 3 levels. */
  private warmUp(): number { return this.startLevel > 1 ? 1 + 0.4 * Math.max(0, 1 - (this.level - this.startLevel) / 3) : 1; }
  private nextLevel(): void {
    const old = this.K; this.level++; this.served = 0; this.need = ORDERS_BASE + Math.min(2, Math.floor(this.level / 25)); this.lvUI();
    sfx('level');
    if (this.level % LIFE_EVERY === 0) {
      this.lives = Math.min(LIVES + (has('life') ? 1 : 0), this.lives + 1);
      this.feel(20);
    }
    this.levelOverlay(this.level, this.K > old ? 'Novo sushi!' : '');
    if (this.level >= UNLOCK.critic && this.level % 10 === 0) this.criticPending = true;
    this.say('level');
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
    const climbed = this.level - this.startLevel;
    const perf = Math.max(1, Math.min(5, 1 + climbed * 0.45 + this.mood / 100));
    if (reason === 'Prato cheio!') save.jams++;
    if (this.secs < 30) save.quick++;
    if (save.lastLevel >= 10 && this.level > save.lastLevel) save.beats++;
    save.totalSecs += this.secs; save.lastLevel = this.level;
    save.stars = Math.round((save.stars * 0.7 + perf * 0.3) * 100) / 100;
    save.plays++; save.best = Math.max(save.best, this.score);
    save.longest = Math.max(save.longest, this.secs); save.maxLevel = Math.max(save.maxLevel, this.level);
    save.runs = [...save.runs, { date: Date.now(), score: this.score, level: this.level, secs: this.secs, served: this.orders, stars: save.stars,
      start: this.startLevel, earned: this.earnedRun, spent: save.spentPending, golds: this.golds, powers: this.powers, mask: this.pmask, mod: save.mod }].slice(-30);
    save.spentPending = 0;
    const got = award(); persist();
    showResult({
      reason, record, unlocked: got, level: this.level, secs: this.secs, score: this.score, served: this.orders,
      coins: save.coins - this.startCoins, stars: save.stars, starsDelta: save.stars - this.startStars,
    }, () => this.start());
  }

  // ---------- loop ----------
  private update(dt: number): void {
    this.secs += dt; this.tick(dt);
    const sec = Math.floor(this.secs);
    if (sec !== this.shownSec) { this.shownSec = sec; $('lv').textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; }
    this.bubCd -= dt; this.warnedFull -= dt;
    this.eventsTick(dt);
    if (save.helper && !this.zen && (this.helpT -= dt) <= 0) this.assist();
    if ((this.idleT -= dt) <= 0) { this.idleT = 24 + rnd(16); this.say('idle'); }
    if (!this.zen && this.warnedFull <= 0 && this.free().length <= 1) { this.warnedFull = 25; this.say('full'); }
    setMusic(this.zen ? 'zen' : 'game');
    if (!this.zen) setBpm((112 + Math.min(this.level, 30) * 1.4) * (this.frenzy > 0 ? 1.2 : 1));
    this.angle += dt * (this.frenzy > 0 ? SPIN_FRENZY : SPIN) * (1 + Math.min(0.5, this.level * 0.006)) * this.dir; // faster plate = quicker service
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
        const f = c.left / c.dur;
        if (c.kind === 'ninja' && !c.rev && f < 0.45) { c.rev = true; this.drawCust(i); sfx('swap'); }
        if (c.kind === 'tourist' && !c.changed && f < 0.6) this.touristChange(i, c);
        if (c.kind === 'inspector' && !this.zen && this.free().length <= 2) { c.bad = true; this.feel(-1.2 * dt); }
        const b = this.custEls[i].querySelector<HTMLElement>('.bar i')!;
        b.style.width = `${Math.max(0, (c.left / c.dur) * 100)}%`;
        b.style.background = c.left / c.dur < PATIENCE_WARN_FRAC ? '#ff6b5e' : '#7bd66a';
        if (c.left <= 0) { // storms off, leaves a stray dish
          this.cust[i] = null; this.custEls[i].classList.add('gone'); this.cd[i] = STRAY_RESPAWN_DELAY;
          this.chefExp = 'angry'; this.chefT = 1.2; buzz(70); sfx('miss');
          if (!this.zen) {
            this.lost++; save.lost++; this.streak = 0; this.say('miss');
            if (c.group !== undefined) this.groups.delete(c.group);
            if (c.kind === 'influencer') this.feel(-12);
            if (c.kind === 'critic') { this.lives = Math.max(0, this.lives - 1); this.feel(-30); this.say('criticFail', true); }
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
    if (this.thiefSlot >= 0) { const sl = this.slots[this.thiefSlot]; this.catEl.style.left = sl.style.left; this.catEl.style.top = sl.style.top; }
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