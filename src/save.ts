import { CHEF, CUSTOMERS } from './assets';

export interface Run { date: number; score: number; level: number; secs: number; served: number; stars: number }
const fresh = () => ({
  coins: 0, stars: 2.5, best: 0, longest: 0, maxLevel: 1, served: 0, earned: 0, plays: 0, rainbows: 0, goldens: 0,
  owned: ['chef0'] as string[], chef: 'chef0', hat: '', outfit: '',
  stock: { freeze: 0, swap: 0, clean: 0 }, ach: [] as string[], unlocked: [] as string[], runs: [] as Run[],
});
export type Save = ReturnType<typeof fresh>;

function load(): Save {
  const s = fresh();
  try {
    Object.assign(s, JSON.parse(localStorage.getItem('sushiSave') ?? '{}'));
    s.best = Math.max(s.best, Number(localStorage.getItem('sushiBest')) || 0);
  } catch { /* storage blocked or corrupt: start fresh */ }
  return s;
}
export const save: Save = load();
export function persist(): void {
  try { localStorage.setItem('sushiSave', JSON.stringify(save)); } catch { /* ignore */ }
}

export type Slot = 'chef' | 'hat' | 'outfit' | 'upgrade';
export interface Item { id: string; slot: Slot; name: string; price: number; perk: string; img?: string; art?: string }
const rect = (x: number, y: number, w: number, h: number, c: string): string => `<path fill="${c}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`;
const kimono = (a: string, b: string): string =>
  rect(9, 16, 14, 16, a) + rect(13, 16, 2, 6, b) + rect(17, 16, 2, 6, b) + rect(15, 21, 2, 3, b) + rect(9, 24, 14, 3, b);

export const ITEMS: Item[] = [
  { id: 'chef0', slot: 'chef', name: 'Chef clássico', price: 0, perk: 'Sem bônus', img: CHEF },
  { id: 'chef1', slot: 'chef', name: 'Hana', price: 200, perk: '+10% moedas', img: CUSTOMERS[0] },
  { id: 'chef2', slot: 'chef', name: 'Kenji', price: 300, perk: '+8% paciência', img: CUSTOMERS[1] },
  { id: 'chef3', slot: 'chef', name: 'Yumi', price: 350, perk: 'Humor começa +15', img: CUSTOMERS[2] },
  { id: 'chef4', slot: 'chef', name: 'Taro', price: 450, perk: 'Sushi dourado 2× mais comum', img: CUSTOMERS[3] },
  { id: 'hat1', slot: 'hat', name: 'Bandana', price: 120, perk: 'Humor começa +5', art: rect(8, 3, 16, 3, '#e8453c') + rect(23, 5, 3, 4, '#e8453c') + rect(15, 3, 2, 2, '#fff') },
  { id: 'hat2', slot: 'hat', name: 'Toque branco', price: 250, perk: '+5% paciência', art: rect(9, 0, 14, 4, '#fff') + rect(10, 4, 12, 2, '#ccc') },
  { id: 'hat3', slot: 'hat', name: 'Coroa', price: 900, perk: '+15% moedas', art: rect(10, 2, 12, 3, '#ffd600') + rect(10, 0, 2, 2, '#ffd600') + rect(15, 0, 2, 2, '#ffd600') + rect(20, 0, 2, 2, '#ffd600') },
  { id: 'fit1', slot: 'outfit', name: 'Yukata índigo', price: 600, perk: 'Sushi arco-íris 2×', art: kimono('#3949ab', '#fff') },
  { id: 'fit2', slot: 'outfit', name: 'Kimono de seda', price: 1500, perk: 'Sushi arco-íris 3×', art: kimono('#ad1457', '#f8bbd0') },
  { id: 'fit3', slot: 'outfit', name: 'Kimono dourado', price: 3000, perk: 'Sushi arco-íris 4×', art: kimono('#f9a825', '#6d1b1b') },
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

export const has = (id: string): boolean => [save.chef, save.hat, save.outfit].includes(id) || (ITEMS.find((i) => i.id === id)?.slot === 'upgrade' && save.owned.includes(id));
export function avatar(chef = save.chef, hat = save.hat, outfit = save.outfit): string {
  const art = [outfit, hat].map((id) => ITEMS.find((i) => i.id === id)?.art ?? '').join('');
  return `<span class="av"><img src="${ITEMS.find((i) => i.id === chef)?.img ?? CHEF}" alt="Chef"><svg viewBox="0 0 32 40" shape-rendering="crispEdges">${art}</svg></span>`;
}

export const ACHIEVEMENTS: { id: string; name: string; reward: number; done: () => boolean }[] = [
  { id: 'first', name: 'Primeiros 10 pedidos', reward: 30, done: () => save.served >= 10 },
  { id: 'hundred', name: '100 pedidos atendidos', reward: 200, done: () => save.served >= 100 },
  { id: 'vet', name: '250 pedidos atendidos', reward: 200, done: () => save.served >= 250 },
  { id: 'lv5', name: 'Chegar ao nível 5', reward: 80, done: () => save.maxLevel >= 5 },
  { id: 'lv10', name: 'Chegar ao nível 10', reward: 300, done: () => save.maxLevel >= 10 },
  { id: 'lv50', name: 'Chegar ao nível 50', reward: 1000, done: () => save.maxLevel >= 50 },
  { id: 'lv100', name: 'Chegar ao nível 100', reward: 2000, done: () => save.maxLevel >= 100 },
  { id: 'five', name: 'Sobreviver 5 minutos', reward: 150, done: () => save.longest >= 300 },
  { id: 'ten', name: 'Sobreviver 10 minutos', reward: 150, done: () => save.longest >= 600 },
  { id: 'rain', name: 'Usar 5 sushis arco-íris', reward: 100, done: () => save.rainbows >= 5 },
  { id: 'gold', name: 'Servir 20 sushis dourados', reward: 100, done: () => save.goldens >= 20 },
  { id: 'star', name: 'Carreira 4 estrelas', reward: 250, done: () => save.stars >= 4 },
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