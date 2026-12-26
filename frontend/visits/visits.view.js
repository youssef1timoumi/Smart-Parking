// V · the visit journal: who is inside now, entries, exits and refusals.
import { h, icon, table, badge, money, dateTime, duration, stat } from '/shared/layout.js';
import { STATUSES } from './visits.model.js';

const LABEL = { OPEN: 'Dans le parking', CLOSED: 'Terminée', DENIED: 'Refusée' };
const TONE = { OPEN: 'blue', CLOSED: 'green', DENIED: 'red' };
const REASONS = {
  CARD_UNKNOWN: 'Carte inconnue', CARD_BLOCKED: 'Carte bloquée', CARD_EXPIRED: 'Carte expirée',
  CARD_NOT_ASSIGNED: 'Carte non attribuée', INSUFFICIENT_BALANCE: 'Solde insuffisant',
};

export function summary(visits) {
  const count = (s) => visits.filter((v) => v.status === s).length;
  const revenue = visits.reduce((s, v) => s + (v.charged || 0), 0);
  return h('div', { class: 'stats' },
    stat({ label: 'Dans le parking', value: count('OPEN'), tone: 'accent', iconName: 'visits' }),
    stat({ label: 'Visites terminées', value: count('CLOSED'), tone: 'green', iconName: 'check' }),
    stat({ label: 'Refus', value: count('DENIED'), tone: 'red', iconName: 'ban' }),
    stat({ label: 'Encaissé', value: money(revenue), sub: 'sur les visites affichées', iconName: 'coins' }));
}

export function toolbar({ status, uid, onFilter, onSearch, live, onLive }) {
  let timer;
  return h('div', { class: 'toolbar' },
    h('label', { class: 'search' }, icon('search'),
      h('input', { type: 'search', placeholder: 'UID de la carte', value: uid, 'aria-label': 'UID',
        oninput: (e) => { clearTimeout(timer); timer = setTimeout(() => onSearch(e.target.value), 300); } })),
    h('select', { 'aria-label': 'Statut', onchange: (e) => onFilter(e.target.value) },
      [['', 'Toutes'], ...STATUSES.map((s) => [s, LABEL[s]])].map(([v, l]) => h('option', { value: v, selected: v === status }, l))),
    h('span', { class: 'spacer' }),
    h('label', { class: 'check-row' }, h('input', { type: 'checkbox', checked: live, onchange: (e) => onLive(e.target.checked) }), 'Actualiser toutes les 5 s'));
}

export function visitsTable(rows) {
  return table({
    rows,
    empty: 'Aucune visite. Passez une carte sur la borne (ou lancez scripts/demo.js).',
    columns: [
      { label: 'Carte', cell: (v) => h('a', { class: 'mono', href: `/cards/?uid=${encodeURIComponent(v.uid)}` }, v.uid) },
      { label: 'Statut', cell: (v) => badge(LABEL[v.status] || v.status, TONE[v.status]) },
      { label: 'Entrée', cell: (v) => dateTime(v.entryAt) },
      { label: 'Sortie', cell: (v) => (v.status === 'DENIED' ? h('span', { class: 'muted' }, REASONS[v.reason] || v.reason) : dateTime(v.exitAt)) },
      { label: 'Durée', cell: (v) => (v.status === 'CLOSED' ? duration(v.durationSec) : '—') },
      { label: 'Borne', cell: (v) => h('span', { class: 'mono muted' }, v.deviceId || '—') },
      { label: 'Débité', class: 'num', cell: (v) => (v.status === 'CLOSED' ? h('strong', {}, money(v.charged)) : '—') },
    ],
  });
}
