import { setMusic, sfx, syncAudio } from './audio';
import { ic, logoUrl } from './pixel';
import { ACHIEVEMENTS, ITEMS, POWERS, avatar, award, claim, claimable, persist, save, resetSave, applySettings, type Power, type Settings, type Slot } from './save';

type Tab = 'home' | 'store' | 'goals' | 'stats' | 'settings';
let armed = false; // reset confirmation step
const esc = (t: string): string => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export interface Result {
  reason: string; record: boolean; unlocked: string[]; level: number; secs: number; score: number; served: number;
  coins: number; stars: number; starsDelta: number;
}
const clock = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const stars = (n: number): string => ic('star').repeat(Math.round(n)) + ic('star0').repeat(5 - Math.round(n));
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
    <div><h1>Fim de jogo</h1><p>${r.reason}</p>${r.record ? `<span class="chip">${ic('trophy')} Novo recorde!</span>` : ''}</div>
    <div class="tiles">${tile('Pontos', r.score)}${tile('Nível', r.level)}${tile('Tempo', clock(r.secs))}</div>
    <div class="grid" style="width:100%">
      <div class="card"><small>Moedas (saldo da partida)</small>${sign(r.coins)}<small>Total ${ic('coin')} ${save.coins}</small></div>
      <div class="card"><small>Estrelas da carreira</small>${sign(r.starsDelta, 2)}<small>Agora ${ic('star')} ${r.stars.toFixed(2)}</small></div>
    </div>
    <p>${r.served} pedidos atendidos${r.unlocked.length ? `<br>${ic('trophy')} Para resgatar: ${r.unlocked.join(', ')}` : ''}</p>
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
  setMusic('lobby');
  let body = '';
  if (tab === 'home') {
    body = `<img class="logo" src="${logoUrl()}" alt="Sushi Giratório">
      <p class="hello">${save.name ? `Olá, <b>${esc(save.name)}</b>!` : 'Defina seu nome em Ajustes'}</p>
      <div class="stage">${avatar()}</div>
      <div><div class="stars">${stars(save.stars)}</div><small>Carreira ${save.stars.toFixed(1)}. Mais estrelas trazem mais VIPs.</small></div>
      <div class="tiles">${tile('Recorde', save.best)}${tile('Maior nível', save.maxLevel)}${tile('Mais longa', clock(save.longest))}</div>
      <button class="play" data-a="play">Jogar</button>`;
  } else if (tab === 'store') {
    const group = (slot: Slot, title: string): string => `<h2>${title}</h2><div class="grid">` + ITEMS.filter((i) => i.slot === slot).map((i) => {
      const owned = save.owned.includes(i.id);
      const on = [save.chef, save.hat, save.outfit].includes(i.id) || (slot === 'upgrade' && owned);
      const label = !owned ? `${ic('coin')} ${i.price}` : slot === 'upgrade' ? 'Ativo' : on ? (slot === 'chef' ? 'Em uso' : 'Tirar') : 'Usar';
      const off = (!owned && save.coins < i.price) || (owned && (slot === 'upgrade' || (slot === 'chef' && on)));
      const pic = slot === 'upgrade' ? `<span class="emoji">${ic('star')}</span>` : slot === 'chef' ? avatar(i.id, '', '') : avatar(save.chef, slot === 'hat' ? i.id : '', slot === 'outfit' ? i.id : '');
      return `<div class="card${on ? ' on' : ''}">${pic}<b>${i.name}</b><small>${i.perk}</small><button data-a="item" data-id="${i.id}" ${off ? 'disabled' : ''}>${label}</button></div>`;
    }).join('') + '</div>';
    body = '<h2>Power-ups para levar</h2><div class="grid">' + (Object.keys(POWERS) as Power[]).map((p) =>
      `<div class="card"><b>${POWERS[p].name}</b><small>Você tem ${save.stock[p]}</small><button data-a="stock" data-id="${p}" ${save.coins < POWERS[p].stock ? 'disabled' : ''}>${ic('coin')} ${POWERS[p].stock}</button></div>`).join('') + '</div>'
      + group('chef', 'Chefs') + group('hat', 'Chapéus') + group('outfit', 'Roupas') + group('upgrade', 'Melhorias');
  } else if (tab === 'goals') {
    const p = progress();
    const rank = (id: string): number => (claimable(id) ? 0 : save.ach.includes(id) ? 2 : 1);
    body = '<h2>Conquistas</h2><div class="grid">' + [...ACHIEVEMENTS].sort((a, b) => rank(a.id) - rank(b.id)).map((a) => {
      const ready = claimable(a.id), paid = save.ach.includes(a.id);
      const [v, goal] = p[a.id];
      const pct = ready || paid ? 100 : Math.min(100, (v / goal) * 100);
      return `<div class="card ${ready ? 'ready' : paid ? '' : 'locked'}"><span class="emoji">${ic('trophy')}</span><b>${a.name}</b><div class="meter"><i style="width:${pct}%"></i></div>
        <button data-a="claim" data-id="${a.id}" ${ready ? '' : 'disabled'}>${paid ? '✓ Resgatado' : `${ready ? 'Resgatar ' : ''}${ic('coin')} ${a.reward}`}</button></div>`;
    }).join('') + '</div>';
  } else if (tab === 'settings') {
    const sw = (id: keyof Settings, title: string, sub: string): string => `<div class="card line"><span><b>${title}</b><small>${sub}</small></span>
      <button class="tg ${save.settings[id] ? 'on' : ''}" data-a="toggle" data-id="${id}">${save.settings[id] ? 'Ligado' : 'Desligado'}</button></div>`;
    const soon = (title: string, sub: string): string => `<div class="card line locked"><span><b>${title}</b><small>${sub}</small></span><button disabled>Em breve</button></div>`;
    body = `<h2>Perfil</h2><div class="card wide"><small>Seu nome (fica só neste aparelho)</small>
      <div class="field"><input id="nameIn" maxlength="16" value="${esc(save.name)}" placeholder="Seu nome"><button data-a="name">Salvar</button></div></div>
      <h2>Jogo</h2><div class="stack">${sw('sound', 'Efeitos sonoros', 'Cliques, pratos, pedidos e power-ups')}${sw('music', 'Música', 'Trilha em 8 bits do restaurante')}${sw('vibration', 'Vibração', 'Quando um cliente desiste ou a partida acaba')}${sw('reduceMotion', 'Reduzir animações', 'Sem voo do sushi e sem efeitos de queda')}</div>
      <h2>Em breve</h2><div class="stack">${soon('Idioma', 'Português, English, Español')}${soon('Backup na nuvem', 'Levar seu progresso para outro aparelho')}</div>
      <h2>Zona de perigo</h2><div class="card wide danger">${armed
        ? '<b>Apagar tudo?</b><small>Moedas, itens, recordes e conquistas serão perdidos. Nome e ajustes ficam.</small><div class="field"><button data-a="cancel">Cancelar</button><button class="danger" data-a="reset2">Sim, apagar</button></div>'
        : '<b>Reiniciar o jogo</b><small>Apaga todo o progresso e começa do zero.</small><button class="danger" data-a="reset1">Reiniciar progresso</button>'}</div>`;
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
  const tabs = ([['home', `${ic('house')} Início`], ['store', `${ic('bag')} Loja`], ['goals', `${ic('trophy')} ${ready || 'Metas'}`], ['stats', `${ic('chart')} Dados`]] as const)
    .map(([id, name]) => `<button data-a="tab" data-id="${id}" class="${id === tab ? 'on' : ''}">${name}</button>`).join('');
  const scroll = el.querySelector('main')?.scrollTop ?? 0;
  el.innerHTML = `<div class="noren"></div><header><span>${save.name ? esc(save.name) : 'Sushi Giratório'}</span><span class="hd"><span class="chip">${ic('coin')} ${save.coins}</span><button class="gear ${tab === 'settings' ? 'on' : ''}" data-a="tab" data-id="settings" aria-label="Ajustes">${ic('gear')}</button></span></header><main class="${tab}">${body}</main><nav>${tabs}</nav>`;
  el.style.display = 'flex';
  el.querySelector('main')!.scrollTop = scroll;
  el.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
    b.onclick = () => {
      const { a, id = '' } = b.dataset;
      sfx(['stock', 'item', 'claim'].includes(a ?? '') ? 'buy' : 'click');
      if (a === 'play') { el.style.display = 'none'; play(); return; }
      if (a === 'tab') { armed = false; el.querySelector('main')!.scrollTop = 0; showLobby(play, id as Tab); return; }
      if (a === 'name') {
        save.name = el.querySelector<HTMLInputElement>('#nameIn')!.value.trim().slice(0, 16); persist(); showLobby(play, tab); return;
      }
      if (a === 'toggle') { save.settings[id as keyof Settings] = !save.settings[id as keyof Settings]; applySettings(); syncAudio(); persist(); showLobby(play, tab); return; }
      if (a === 'reset1' || a === 'cancel') { armed = a === 'reset1'; showLobby(play, tab); return; }
      if (a === 'reset2') { armed = false; resetSave(); applySettings(); syncAudio(); showLobby(play, 'home'); return; }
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