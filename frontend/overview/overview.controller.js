// C · Overview (api-gateway, Arij Abidi): health of the 6 services through GET /health, and a few totals.
// Each total is loaded on its own: a stopped service only blanks its own tile.
import { get } from '/shared/api.js';
import { mountLayout, h, icon, stat, money, loading } from '/shared/layout.js';
import { NAV } from '/shared/layout.js';

const { main, actions } = mountLayout({ page: 'overview', title: 'Vue d\'ensemble', subtitle: 'Les 6 microservices derrière la gateway, en direct.' });
const stats = h('div', { class: 'stats' });
const health = h('div', { class: 'health' }, loading());
actions.append(h('button', { class: 'btn btn-ghost', onclick: () => load() }, icon('refresh'), 'Actualiser'));
main.append(stats,
  h('section', { class: 'panel panel-pad' },
    h('div', { class: 'panel-head' }, h('h2', {}, 'Santé des services'), h('span', { class: 'muted' }, 'GET /health')),
    health));

const tile = async (label, iconName, fn, tone) => {
  try { return stat({ label, iconName, tone, ...(await fn()) }); } catch { return stat({ label, iconName, value: '—', sub: 'service indisponible', tone: 'red' }); }
};

async function load() {
  // health answers 503 when one service is down, so read the body either way
  const res = await fetch('/health', { cache: 'no-store' }).catch(() => null);
  const body = res ? await res.json().catch(() => null) : null;
  const owners = Object.fromEntries(NAV.map((n) => [n.service, n.owner]));
  const services = body ? { 'api-gateway': body.gateway, ...body.services } : { 'api-gateway': 'down' };
  health.replaceChildren(...Object.entries(services).map(([name, status]) =>
    h('div', { class: `health-item ${status === 'ok' ? 'up' : 'down'}` }, h('span', { class: 'dot' }),
      h('div', {}, h('strong', {}, name), h('small', {}, `${status === 'ok' ? 'opérationnel' : 'arrêté'} · ${owners[name] || ''}`)))));

  stats.replaceChildren(...await Promise.all([
    tile('Clients', 'clients', async () => ({ value: (await get('/api/clients?limit=1')).total })),
    tile('Cartes', 'cards', async () => { const c = await get('/api/cards'); return { value: c.length, sub: `${c.filter((x) => x.status === 'ACTIVE').length} actives` }; }),
    tile('Dans le parking', 'visits', async () => ({ value: (await get('/api/visits?status=OPEN&limit=500')).length }), 'accent'),
    tile('Recharges encaissées', 'coins', async () => { const s = await get('/api/payments/summary'); return { value: money(s.recharges.total), sub: `net ${money(s.net)}` }; }, 'green'),
    tile('Bornes en ligne', 'devices', async () => { const d = await get('/api/devices'); return { value: `${d.filter((x) => x.online).length} / ${d.length}` }; }),
  ]));
}

load();
setInterval(load, 10000);
