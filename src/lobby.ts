import { ACHIEVEMENTS, ITEMS, POWERS, avatar, award, claim, claimable, persist, save, type Power, type Slot } from './save';

type Tab = 'home' | 'store' | 'goals' | 'stats';
export interface Result {
  reason: string; record: boolean; unlocked: string[]; level: number; secs: number; score: number; served: number;
  coins: number; stars: number; starsDelta: number;
}
const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const stars = (n: number): string => `${'★'.repeat(Math.round(n))}${'☆'.repeat(5 - Math.round(n))}`;
const tile = (label: string, value: string | number): string => `<div class="card"><span class="big">${value}</span><small>${label}</small></div>`;
const root = (): HTMLElement => document.getElementById('over')!;
const progress = (): Record<string, [number, number]> => ({
  first: [save.served, 10], hundred: [save.served, 100], vet: [save.served, 250],
  lv5: [save.maxLevel, 5], lv10: [save.maxLevel, 10], lv50: [save.maxLevel, 50], lv100: [save.maxLevel, 100],
  five: [save.longest, 300], ten: [save.longest, 600], rain: [save.rainbows, 5], gold: [save.goldens, 20], star: [save.stars, 4],
});

export function showResult(r: Result, play: () => void): void {
  const el = root();
  const sign = (n: number, d = 0): string => `<span class="big ${n < 0 ? 'down' : 'up'}">${n < 0 ? '▼' : '▲'} ${Math.abs(n).toFixed(d)}</span>`;
  el.innerHTML = `<div class="noren"></div><main class="home">
    <div><h1>Fim de jogo</h1><p>${r.reason}</p>${r.record ? '<span class="chip">🎉 Novo recorde!</span>' : ''}</div>
    <div class="tiles">${tile('Pontos', r.score)}${tile('Nível', r.level)}${tile('Tempo', clock(r.secs))}</div>
    <div class="grid" style="width:100%">
      <div class="card"><small>Moedas (saldo da partida)</small>${sign(r.coins)}<small>Total 🪙 ${save.coins}</small></div>
      <div class="card"><small>Estrelas da carreira</small>${sign(r.starsDelta, 2)}<small>Agora ★ ${r.stars.toFixed(2)}</small></div>
    </div>
    <p>${r.served} pedidos atendidos${r.unlocked.length ? `<br>🏆 Para resgatar: ${r.unlocked.join(', ')}` : ''}</p>
  </main><footer><button class="play" id="again" disabled>Jogar de novo</button><button id="home" disabled>Início</button></footer>`;
  el.style.display = 'flex';
  const again = el.querySelector<HTMLButtonElement>('#again')!, home = el.querySelector<HTMLButtonElement>('#home')!;
  again.onclick = () => { el.style.display = 'none'; play(); };
  home.onclick = () => showLobby(play);
  setTimeout(() => { again.disabled = home.disabled = false; }, 700); // no accidental skip while still tapping
}

export function showLobby(play: () => void, tab: Tab = 'home'): void {
  const el = root();
  award();
  let body = '';
  if (tab === 'home') {
    body = `<h1>Sushi Giratório</h1>
      <div class="stage">${avatar()}</div>
      <div><div class="stars">${stars(save.stars)}</div><small>Carreira ${save.stars.toFixed(1)}. Mais estrelas trazem mais VIPs.</small></div>
      <div class="tiles">${tile('Recorde', save.best)}${tile('Maior nível', save.maxLevel)}${tile('Mais longa', clock(save.longest))}</div>
      <button class="play" data-a="play">Jogar</button>`;
  } else if (tab === 'store') {
    const group = (slot: Slot, title: string): string => `<h2>${title}</h2><div class="grid">` + ITEMS.filter((i) => i.slot === slot).map((i) => {
      const owned = save.owned.includes(i.id);
      const on = [save.chef, save.hat, save.outfit].includes(i.id) || (slot === 'upgrade' && owned);
      const label = !owned ? `🪙 ${i.price}` : slot === 'upgrade' ? 'Ativo' : on ? (slot === 'chef' ? 'Em uso' : 'Tirar') : 'Usar';
      const off = (!owned && save.coins < i.price) || (owned && (slot === 'upgrade' || (slot === 'chef' && on)));
      const pic = slot === 'upgrade' ? '<span class="emoji">🛠️</span>' : slot === 'chef' ? avatar(i.id, '', '') : avatar(save.chef, slot === 'hat' ? i.id : '', slot === 'outfit' ? i.id : '');
      return `<div class="card${on ? ' on' : ''}">${pic}<b>${i.name}</b><small>${i.perk}</small><button data-a="item" data-id="${i.id}" ${off ? 'disabled' : ''}>${label}</button></div>`;
    }).join('') + '</div>';
    body = '<h2>Power-ups para levar</h2><div class="grid">' + (Object.keys(POWERS) as Power[]).map((p) =>
      `<div class="card"><b>${POWERS[p].name}</b><small>Você tem ${save.stock[p]}</small><button data-a="stock" data-id="${p}" ${save.coins < POWERS[p].stock ? 'disabled' : ''}>🪙 ${POWERS[p].stock}</button></div>`).join('') + '</div>'
      + group('chef', 'Chefs') + group('hat', 'Chapéus') + group('outfit', 'Roupas') + group('upgrade', 'Melhorias');
  } else if (tab === 'goals') {
    const p = progress();
    const rank = (id: string): number => (claimable(id) ? 0 : save.ach.includes(id) ? 2 : 1);
    body = '<h2>Conquistas</h2><div class="grid">' + [...ACHIEVEMENTS].sort((a, b) => rank(a.id) - rank(b.id)).map((a) => {
      const ready = claimable(a.id), paid = save.ach.includes(a.id);
      const [v, goal] = p[a.id];
      const pct = ready || paid ? 100 : Math.min(100, (v / goal) * 100);
      return `<div class="card ${ready ? 'ready' : paid ? '' : 'locked'}"><span class="emoji">🏆</span><b>${a.name}</b><div class="meter"><i style="width:${pct}%"></i></div>
        <button data-a="claim" data-id="${a.id}" ${ready ? '' : 'disabled'}>${paid ? '✓ Resgatado' : `${ready ? 'Resgatar ' : ''}🪙 ${a.reward}`}</button></div>`;
    }).join('') + '</div>';
  } else {
    const line = save.runs.map((r, i) => `${save.runs.length < 2 ? 0 : (i / (save.runs.length - 1)) * 300},${100 - (r.stars - 1) * 25}`).join(' ');
    const rows: [string, string | number][] = [['Maior pontuação', save.best], ['Partida mais longa', clock(save.longest)], ['Maior nível', save.maxLevel],
      ['Partidas', save.plays], ['Pedidos atendidos', save.served], ['Moedas ganhas', save.earned], ['Arco-íris usados', save.rainbows], ['Dourados servidos', save.goldens]];
    body = `<h2>Recordes</h2><div class="grid">${rows.map(([k, v]) => tile(k, v)).join('')}</div>`
      + `<h2>Estrelas nas últimas partidas</h2><div class="card">${save.runs.length > 1 ? `<svg class="graph" viewBox="-4 -4 308 108"><polyline points="${line}"/></svg>` : 'Jogue 2 partidas para ver o gráfico.'}</div>`
      + '<h2>Últimas partidas</h2><div class="grid">' + save.runs.slice(-6).reverse().map((r) =>
        tile(`${new Date(r.date).toLocaleDateString('pt-BR')} · nível ${r.level} · ${clock(r.secs)}`, r.score)).join('') + '</div>';
  }
  const ready = ACHIEVEMENTS.filter((a) => claimable(a.id)).length;
  const tabs = ([['home', '🏠 Início'], ['store', '🛍️ Loja'], ['goals', `🏆 ${ready || 'Metas'}`], ['stats', '📊 Dados']] as const)
    .map(([id, name]) => `<button data-a="tab" data-id="${id}" class="${id === tab ? 'on' : ''}">${name}</button>`).join('');
  const scroll = el.querySelector('main')?.scrollTop ?? 0;
  el.innerHTML = `<div class="noren"></div><header><span>Sushi Giratório</span><span class="chip">🪙 ${save.coins}</span></header><main class="${tab}">${body}</main><nav>${tabs}</nav>`;
  el.style.display = 'flex';
  el.querySelector('main')!.scrollTop = scroll;
  el.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
    b.onclick = () => {
      const { a, id = '' } = b.dataset;
      if (a === 'play') { el.style.display = 'none'; play(); return; }
      if (a === 'tab') { el.querySelector('main')!.scrollTop = 0; showLobby(play, id as Tab); return; }
      if (a === 'claim') claim(id);
      else if (a === 'stock') {
        const p = id as Power;
        if (save.coins < POWERS[p].stock) return;
        save.coins -= POWERS[p].stock; save.stock[p]++;
      } else {
        const it = ITEMS.find((i) => i.id === id)!;
        if (!save.owned.includes(id)) {
          if (save.coins < it.price) return;
          save.coins -= it.price; save.owned.push(id);
        }
        if (it.slot !== 'upgrade') save[it.slot] = save[it.slot] === id && it.slot !== 'chef' ? '' : id;
      }
      persist(); showLobby(play, tab);
    };
  });
}