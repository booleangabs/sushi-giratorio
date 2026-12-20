import { portrait, type Expr } from './pixel';

export interface Run {
  date: number; score: number; level: number; secs: number; served: number; stars: number;
  mod?: boolean; start?: number; earned?: number; spent?: number; golds?: number; powers?: number; mask?: number;
}
const fresh = () => ({
  coins: 0, stars: 2.5, best: 0, longest: 0, maxLevel: 1, served: 0, earned: 0, plays: 0, rainbows: 0, goldens: 0,
  lastLevel: 1, spentTotal: 0, spentPending: 0, pw: { freeze: 0, swap: 0, clean: 0 }, lost: 0, quits: 0, jams: 0, quick: 0,
  rainbowFull: 0, rainbowWasted: 0, totalSecs: 0, beats: 0,
  pet: '', helper: '', mod: false, seen: [] as string[], dex: Array(10).fill(0) as number[], eggs: [] as string[], kinds: {} as Record<string, number>,
  critics: 0, groups: 0, shoos: 0, wipes: 0, wasabi: 0, tips: 0, inspOk: 0,
  name: '', settings: { sound: true, music: true, vibration: true, reduceMotion: false, bubbles: true },
  owned: ['chef0'] as string[], chef: 'chef0', hat: '', outfit: '',
  stock: { freeze: 0, swap: 0, clean: 0 }, ach: [] as string[], unlocked: [] as string[], runs: [] as Run[],
});
export type Save = ReturnType<typeof fresh>;
export type Settings = Save['settings'];

function load(): Save {
  const s = fresh();
  try {
    Object.assign(s, JSON.parse(localStorage.getItem('sushiSave') ?? '{}'));
    s.settings = { ...fresh().settings, ...s.settings }; // new options get defaults on old saves
    s.best = Math.max(s.best, Number(localStorage.getItem('sushiBest')) || 0);
  } catch { /* storage blocked or corrupt: start fresh */ }
  return s;
}
export const save: Save = load();
export function persist(): void {
  try { localStorage.setItem('sushiSave', JSON.stringify(save)); } catch { /* ignore */ }
}

/** Wipes all progress; the player's name and settings stay. */
export function resetSave(): void {
  const keep = { name: save.name, settings: save.settings };
  try { localStorage.removeItem('sushiBest'); } catch { /* ignore */ }
  Object.assign(save, fresh(), keep); persist();
}
/** Every coin spent goes through here, so spending can be tracked. */
export function spend(n: number): void { save.coins -= n; save.spentTotal += n; save.spentPending += n; }
const NAMES: Record<string, string> = {
  lara: 'Oi, Lara! A chef mirim chegou!', jiro: 'Jiro? O mestre dos sonhos de sushi!', goku: 'Bora comer igual saiyajin!',
  neo: 'Não existe prato... só a verdade.', mario: 'Mamma mia, que sushi!', bea: 'Beatriz? A chef mais lindo do mundo????',
  claude: 'Claude? Esse nome me parece familiar...', sushi: 'Você se chamou de sushi? Que inception!',
};
/** Easter egg: a few player names get a special greeting. */
export const nameLine = (n: string): string => NAMES[n.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')] ?? '';
export function applySettings(): void { document.body.classList.toggle('calm', save.settings.reduceMotion); }
export const buzz = (ms: number): void => { if (save.settings.vibration) navigator.vibrate?.(ms); };

export type Slot = 'chef' | 'hat' | 'outfit' | 'pet' | 'helper' | 'upgrade';
export interface Item { id: string; slot: Slot; name: string; price: number; perk: string }

export const ITEMS: Item[] = [
  { id: 'chef0', slot: 'chef', name: 'Chef clássico', price: 0, perk: 'Sem bônus' },
  { id: 'chef1', slot: 'chef', name: 'Hana', price: 200, perk: '+10% moedas' },
  { id: 'chef2', slot: 'chef', name: 'Kenji', price: 300, perk: '+8% paciência' },
  { id: 'chef3', slot: 'chef', name: 'Yumi', price: 350, perk: 'Humor começa +15' },
  { id: 'chef4', slot: 'chef', name: 'Taro', price: 450, perk: 'Sushi dourado 2× mais comum' },
  { id: 'chef5', slot: 'chef', name: 'Lara', price: 15000, perk: 'Dourado 3×, arco-íris 3×, +30% moedas' },
  { id: 'hat1', slot: 'hat', name: 'Bandana', price: 120, perk: 'Humor começa +5' },
  { id: 'hat2', slot: 'hat', name: 'Toque branco', price: 250, perk: '+5% paciência' },
  { id: 'hat3', slot: 'hat', name: 'Coroa', price: 900, perk: '+15% moedas' },
  { id: 'fit1', slot: 'outfit', name: 'Yukata índigo', price: 600, perk: 'Sushi arco-íris 2×' },
  { id: 'fit2', slot: 'outfit', name: 'Kimono de seda', price: 1500, perk: 'Sushi arco-íris 3×' },
  { id: 'fit3', slot: 'outfit', name: 'Kimono dourado', price: 3000, perk: 'Sushi arco-íris 4×' },
  { id: 'pet1', slot: 'pet', name: 'Maneki da Sorte', price: 400, perk: '+30% sushi dourado e arco-íris' },
  { id: 'pet2', slot: 'pet', name: 'Maneki Dourado', price: 600, perk: 'Gorjetas valem 50% mais' },
  { id: 'pet3', slot: 'pet', name: 'Maneki Zen', price: 900, perk: '+6% paciência, humor cai 20% menos' },
  { id: 'pet4', slot: 'pet', name: 'Maneki Charmoso', price: 1200, perk: 'Mais VIPs, +1 moeda por VIP' },
  { id: 'helper1', slot: 'helper', name: 'Zé do Balcão', price: 500, perk: 'Serve um prato a cada 25s' },
  { id: 'helper2', slot: 'helper', name: 'Dona Zefa', price: 600, perk: 'Tira um prato sobrando a cada 20s' },
  { id: 'helper3', slot: 'helper', name: 'Robô Sushi', price: 1500, perk: 'Troca uma esteira de graça a cada 35s' },
  { id: 'helper4', slot: 'helper', name: 'Gato Garçom', price: 2500, perk: '+8s de paciência ao mais apressado a cada 18s' },
  { id: 'life', slot: 'upgrade', name: 'Vida extra', price: 800, perk: '4 vidas em vez de 3' },
  { id: 'cold', slot: 'upgrade', name: 'Gelo reforçado', price: 400, perk: 'Congelar dura +4s' },
  { id: 'grace', slot: 'upgrade', name: 'Mãos rápidas', price: 300, perk: '+3s para destravar o prato' },
];
export const POWERS = {
  freeze: { name: '❄️ Congelar', stock: 25, live: 40 },
  swap: { name: '🔁 Trocar esteira', stock: 18, live: 30 },
  clean: { name: '🧽 Limpar metade', stock: 35, live: 55 },
} as const;
export type Power = keyof typeof POWERS;

export const has = (id: string): boolean => [save.chef, save.hat, save.outfit, save.pet, save.helper].includes(id) || (ITEMS.find((i) => i.id === id)?.slot === 'upgrade' && save.owned.includes(id));
export function avatar(chef = save.chef, hat = save.hat, outfit = save.outfit, expr: Expr = 'idle', frame = 0): string {
  return `<span class="av"><img src="${portrait({ chef, hat, fit: outfit }, expr, frame)}" alt="Chef"></span>`;
}

export interface Ach { hidden?: boolean; id: string; name: string; desc: string; reward: number; done: () => boolean; prog?: () => [number, number] }
const have = (id: string): boolean => save.owned.includes(id);
const anyRun = (f: (r: Run) => boolean): boolean => save.runs.some(f);
const climbed = (r: Run): number => r.level - (r.start ?? 1);
const brokeStreak = (): number => {
  let n = 0;
  for (const r of [...save.runs].reverse()) { if ((r.spent ?? 0) > (r.earned ?? 0)) n++; else break; }
  return Math.min(5, n);
};
const wardrobe = (): Item[] => ITEMS.filter((i) => i.slot === 'hat' || i.slot === 'outfit');
export const ACHIEVEMENTS: Ach[] = [
  // orders
  { id: 'first', name: 'Primeiros 10 pedidos', desc: 'Atenda 10 pedidos.', reward: 30, done: () => save.served >= 10, prog: () => [save.served, 10] },
  { id: 'hundred', name: '100 pedidos atendidos', desc: 'O freguês agradece.', reward: 200, done: () => save.served >= 100, prog: () => [save.served, 100] },
  { id: 'vet', name: '250 pedidos atendidos', desc: 'Já sabe o pedido de cabeça.', reward: 200, done: () => save.served >= 250, prog: () => [save.served, 250] },
  { id: 'thousand', name: 'Mil pedidos', desc: 'Dá para abrir uma franquia.', reward: 600, done: () => save.served >= 1000, prog: () => [save.served, 1000] },
  // levels
  { id: 'lv5', name: 'Chegar ao nível 5', desc: 'Aquecimento.', reward: 80, done: () => save.maxLevel >= 5, prog: () => [save.maxLevel, 5] },
  { id: 'lv10', name: 'Chegar ao nível 10', desc: 'Começa a ficar sério.', reward: 300, done: () => save.maxLevel >= 10, prog: () => [save.maxLevel, 10] },
  { id: 'lv25', name: 'Chegar ao nível 25', desc: 'Pedidos de 4 peças à vista.', reward: 500, done: () => save.maxLevel >= 25, prog: () => [save.maxLevel, 25] },
  { id: 'lv50', name: 'Chegar ao nível 50', desc: 'Poucos chegam aqui.', reward: 1000, done: () => save.maxLevel >= 50, prog: () => [save.maxLevel, 50] },
  { id: 'lv100', name: 'Chegar ao nível 100', desc: 'Lenda do rodízio.', reward: 2000, done: () => save.maxLevel >= 100, prog: () => [save.maxLevel, 100] },
  // time
  { id: 'five', name: 'Sobreviver 5 minutos', desc: 'Uma partida de 5 minutos.', reward: 150, done: () => save.longest >= 300, prog: () => [save.longest, 300] },
  { id: 'ten', name: 'Sobreviver 10 minutos', desc: 'Uma partida de 10 minutos.', reward: 150, done: () => save.longest >= 600, prog: () => [save.longest, 600] },
  { id: 'fifteen', name: 'Sobreviver 15 minutos', desc: 'Uma partida de 15 minutos.', reward: 400, done: () => save.longest >= 900, prog: () => [save.longest, 900] },
  { id: 'thirty', name: 'Sobreviver 30 minutos', desc: 'Meia hora sem derramar um grão de arroz.', reward: 1500, done: () => save.longest >= 1800, prog: () => [save.longest, 1800] },
  { id: 'hour', name: 'Insone', desc: 'Some 1 hora de jogo. Vá tomar um ar.', reward: 300, done: () => save.totalSecs >= 3600, prog: () => [save.totalSecs, 3600] },
  // special sushi
  { id: 'rain', name: 'Usar 5 sushis arco-íris', desc: 'Raros e coloridos.', reward: 100, done: () => save.rainbows >= 5, prog: () => [save.rainbows, 5] },
  { id: 'rain25', name: 'Usar 25 sushis arco-íris', desc: 'Você tem sorte, ou uma roupa cara.', reward: 300, done: () => save.rainbows >= 25, prog: () => [save.rainbows, 25] },
  { id: 'full4', name: 'Quatro de uma vez', desc: 'Um arco-íris que atende 4 peças, 5 vezes.', reward: 150, done: () => save.rainbowFull >= 5, prog: () => [save.rainbowFull, 5] },
  { id: 'wasted', name: 'Brilhou à toa', desc: 'Use o arco-íris sem ninguém esperando, 3 vezes.', reward: 50, done: () => save.rainbowWasted >= 3, prog: () => [save.rainbowWasted, 3] },
  { id: 'gold', name: 'Servir 20 sushis dourados', desc: 'Pontos triplos e moedas extras.', reward: 100, done: () => save.goldens >= 20, prog: () => [save.goldens, 20] },
  { id: 'gold100', name: 'Rei Midas', desc: 'Sirva 100 sushis dourados.', reward: 400, done: () => save.goldens >= 100, prog: () => [save.goldens, 100] },
  { id: 'goldrun', name: 'Banho de ouro', desc: 'Sirva 5 dourados em uma única partida.', reward: 200, done: () => anyRun((r) => (r.golds ?? 0) >= 5) },
  // power-ups
  { id: 'allthree', name: 'Kit completo', desc: 'Use Congelar, Trocar e Limpar na mesma partida.', reward: 100, done: () => anyRun((r) => (r.mask ?? 0) === 7) },
  { id: 'crutch', name: 'Muleta', desc: 'Use 12 power-ups em uma partida. Está tudo bem?', reward: 50, done: () => anyRun((r) => (r.powers ?? 0) >= 12) },
  { id: 'purist', name: 'Purista', desc: 'Suba 8 níveis em uma partida sem nenhum power-up.', reward: 400, done: () => anyRun((r) => climbed(r) >= 8 && (r.powers ?? 0) === 0) },
  { id: 'cleaner', name: 'Faxineiro', desc: 'Use Limpar 20 vezes.', reward: 150, done: () => save.pw.clean >= 20, prog: () => [save.pw.clean, 20] },
  { id: 'freezer', name: 'Geladeira', desc: 'Use Congelar 20 vezes.', reward: 150, done: () => save.pw.freeze >= 20, prog: () => [save.pw.freeze, 20] },
  { id: 'swapper', name: 'Dança das esteiras', desc: 'Use Trocar 20 vezes.', reward: 150, done: () => save.pw.swap >= 20, prog: () => [save.pw.swap, 20] },
  // store
  { id: 'shop1', name: 'Primeira compra', desc: 'Gaste moedas pela primeira vez.', reward: 50, done: () => save.spentTotal > 0 },
  { id: 'dress', name: 'Look completo', desc: 'Use chapéu e roupa ao mesmo tempo.', reward: 80, done: () => !!save.hat && !!save.outfit },
  { id: 'spend2k', name: 'Cliente fiel', desc: 'Gaste 2.000 moedas no total.', reward: 150, done: () => save.spentTotal >= 2000, prog: () => [save.spentTotal, 2000] },
  { id: 'spend20k', name: 'Gastão', desc: 'Gaste 20.000 moedas no total.', reward: 500, done: () => save.spentTotal >= 20000, prog: () => [save.spentTotal, 20000] },
  { id: 'closet', name: 'Guarda-roupa cheio', desc: 'Tenha todos os chapéus e roupas.', reward: 300, done: () => wardrobe().every((i) => have(i.id)), prog: () => [wardrobe().filter((i) => have(i.id)).length, wardrobe().length] },
  { id: 'lara', name: 'Dona do pedaço', desc: 'Contrate a Lara.', reward: 1000, done: () => have('chef5') },
  { id: 'all', name: 'Loja zerada', desc: 'Compre tudo na loja.', reward: 2000, done: () => ITEMS.every((i) => have(i.id)), prog: () => [ITEMS.filter((i) => have(i.id)).length, ITEMS.length] },
  // roast
  { id: 'broke', name: 'Consumista', desc: 'Gaste mais do que ganha por 5 partidas seguidas.', reward: 100, done: () => brokeStreak() >= 5, prog: () => [brokeStreak(), 5] },
  { id: 'quick', name: 'Já?', desc: 'Perca em menos de 30 segundos, 3 vezes.', reward: 20, done: () => save.quick >= 3, prog: () => [save.quick, 3] },
  { id: 'jam3', name: 'Entupidor', desc: 'Termine 5 partidas com o prato cheio.', reward: 30, done: () => save.jams >= 5, prog: () => [save.jams, 5] },
  { id: 'lose100', name: 'Sai de graça', desc: 'Deixe 100 clientes irem embora.', reward: 100, done: () => save.lost >= 100, prog: () => [save.lost, 100] },
  { id: 'quits', name: 'Desistente', desc: 'Encerre 10 partidas pelo menu de pausa.', reward: 30, done: () => save.quits >= 10, prog: () => [save.quits, 10] },
  // restarts start at half of the last final level
  { id: 'climb10', name: 'Subida rápida', desc: 'Suba 10 níveis em uma partida.', reward: 100, done: () => anyRun((r) => climbed(r) >= 10) },
  { id: 'climb25', name: 'Escalada', desc: 'Suba 25 níveis em uma partida.', reward: 500, done: () => anyRun((r) => climbed(r) >= 25) },
  { id: 'hot', name: 'Recomeço de fogo', desc: 'Sobreviva 3 minutos começando no nível 20 ou mais.', reward: 300, done: () => anyRun((r) => (r.start ?? 1) >= 20 && r.secs >= 180) },
  { id: 'beats', name: 'Superação', desc: 'Passe o nível final da partida anterior (a partir do nível 10) 3 vezes.', reward: 200, done: () => save.beats >= 3, prog: () => [save.beats, 3] },
  { id: 'star', name: 'Carreira 4 estrelas', desc: 'Chegue a 4 estrelas de carreira.', reward: 250, done: () => save.stars >= 4, prog: () => [save.stars, 4] },
  { id: 'star5', name: 'Carreira 5 estrelas', desc: 'Quase perfeito: 4,8 estrelas ou mais.', reward: 800, done: () => save.stars >= 4.8, prog: () => [save.stars, 4.8] },
  { id: 'dex1', name: 'Colecionador de sabores', desc: 'Sirva todos os sushis ao menos uma vez.', reward: 200, done: () => save.dex.every((n) => n > 0), prog: () => [save.dex.filter((n) => n > 0).length, save.dex.length] },
  { id: 'dex100', name: 'Sushidex completo', desc: 'Sirva 100 de cada sushi.', reward: 800, done: () => save.dex.every((n) => n >= 100), prog: () => [save.dex.filter((n) => n >= 100).length, save.dex.length] },
  { id: 'tips100', name: 'Caixinha cheia', desc: 'Recolha 100 moedas de gorjeta.', reward: 150, done: () => save.tips >= 100, prog: () => [save.tips, 100] },
  { id: 'viral', name: 'Postagem viral', desc: 'Atenda 10 influencers.', reward: 150, done: () => (save.kinds.influencer ?? 0) >= 10, prog: () => [save.kinds.influencer ?? 0, 10] },
  { id: 'neto', name: 'Neto favorito', desc: 'Atenda 10 vovós.', reward: 150, done: () => (save.kinds.grandma ?? 0) >= 10, prog: () => [save.kinds.grandma ?? 0, 10] },
  { id: 'ninja10', name: 'Olho de ninja', desc: 'Atenda 10 ninjas, mesmo sem ver o pedido.', reward: 200, done: () => (save.kinds.ninja ?? 0) >= 10, prog: () => [save.kinds.ninja ?? 0, 10] },
  { id: 'alvara', name: 'Alvará em dia', desc: 'Atenda 5 fiscais sem o prato lotar.', reward: 250, done: () => save.inspOk >= 5, prog: () => [save.inspOk, 5] },
  { id: 'mesa', name: 'Mesa farta', desc: 'Complete 10 mesas compartilhadas.', reward: 200, done: () => save.groups >= 10, prog: () => [save.groups, 10] },
  { id: 'critic1', name: 'Crítico conquistado', desc: 'Satisfaça um crítico gastronômico.', reward: 400, done: () => save.critics >= 1 },
  { id: 'critic5', name: 'Estrela Michelin', desc: 'Satisfaça 5 críticos gastronômicos.', reward: 1500, done: () => save.critics >= 5, prog: () => [save.critics, 5] },
  { id: 'gato', name: 'Domador de gatos', desc: 'Espante 10 gatos ladrões.', reward: 150, done: () => save.shoos >= 10, prog: () => [save.shoos, 10] },
  { id: 'rodo', name: 'Rodo e vassoura', desc: 'Limpe 10 derramamentos de shoyu.', reward: 150, done: () => save.wipes >= 10, prog: () => [save.wipes, 10] },
  { id: 'ardeu', name: 'Ardeu!', desc: 'Toque em 15 wasabis que ninguém pediu.', reward: 30, done: () => save.wasabi >= 15, prog: () => [save.wasabi, 15] },
  { id: 'monk', name: 'Monge do sushi', desc: 'Chegue ao nível 10 no modo sem power-ups.', reward: 600, done: () => anyRun((r) => !!r.mod && r.level >= 10) },
  { id: 'tickle', hidden: true, name: 'Cócegas', desc: 'Toque no chef 10 vezes em uma partida.', reward: 50, done: () => save.eggs.includes('tickle') },
  { id: 'namer', hidden: true, name: 'Nome famoso', desc: 'Jogue com um nome que o chef reconhece.', reward: 40, done: () => save.eggs.includes('name') },
  { id: 'both', hidden: true, name: 'Equipe completa', desc: 'Jogue com um bichinho e um assistente ao mesmo tempo.', reward: 100, done: () => !!save.pet && !!save.helper },
];
/** Records newly reached achievements (no payment); returns their names. */
export function award(): string[] {
  const got = ACHIEVEMENTS.filter((a) => !save.unlocked.includes(a.id) && !save.ach.includes(a.id) && a.done());
  got.forEach((a) => save.unlocked.push(a.id));
  if (got.length) persist();
  return got.map((a) => a.name);
}
export const claimable = (id: string): boolean => save.unlocked.includes(id) && !save.ach.includes(id);
export function claim(id: string): void {
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (!a || !claimable(id)) return;
  save.ach.push(id); save.coins += a.reward; persist();
}