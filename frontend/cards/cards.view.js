// V · cards drawn like the white MIFARE cards, plus the table and forms.
import { h, icon, table, badge, money, ago, dateTime, duration, stat } from '/shared/layout.js';
import { STATUSES } from './cards.model.js';

const TONE = { ACTIVE: 'green', BLOCKED: 'red', EXPIRED: 'neutral' };
const LABEL = { ACTIVE: 'Active', BLOCKED: 'Bloquée', EXPIRED: 'Expirée' };
export const statusBadge = (s) => badge(LABEL[s] || s, TONE[s] || 'neutral');

export function summary(cards) {
  const active = cards.filter((c) => c.status === 'ACTIVE').length;
  const total = cards.reduce((s, c) => s + c.balance, 0);
  return h('div', { class: 'stats' },
    stat({ label: 'Cartes', value: cards.length, sub: `${active} active${active > 1 ? 's' : ''}`, iconName: 'cards' }),
    stat({ label: 'Non attribuées', value: cards.filter((c) => !c.assigned).length, sub: 'refusées à la barrière', iconName: 'alert' }),
    stat({ label: 'Solde total', value: money(total), tone: 'accent', iconName: 'coins' }));
}

export function toolbar({ status, onFilter, onSearch, uid }) {
  return h('div', { class: 'toolbar' },
    h('label', { class: 'search' }, icon('search'),
      h('input', { type: 'search', placeholder: 'UID (AA:BB:CC:DD)', value: uid, 'aria-label': 'UID',
        oninput: (e) => onSearch(e.target.value) })),
    h('select', { 'aria-label': 'Statut', onchange: (e) => onFilter(e.target.value) },
      [['', 'Tous les statuts'], ...STATUSES.map((s) => [s, LABEL[s]])].map(([v, l]) => h('option', { value: v, selected: v === status }, l))));
}

export function cardsTable(rows, names, { isAdmin, onOpen, onEdit, onRecharge }) {
  return table({
    rows,
    empty: 'Aucune carte. Ajoutez-en une avec « Nouvelle carte ».',
    onRowClick: onOpen,
    columns: [
      { label: 'UID', cell: (c) => h('div', { class: 'cell-main' }, h('strong', { class: 'mono' }, c.uid), h('small', {}, c.label || '—')) },
      { label: 'Client', cell: (c) => (c.clientId ? (names.get(c.clientId) || h('span', { class: 'mono muted' }, c.clientId.slice(-6))) : badge('Non attribuée', 'amber')) },
      { label: 'Statut', cell: (c) => statusBadge(c.status) },
      { label: 'Solde', class: 'num', cell: (c) => h('strong', {}, money(c.balance)) },
      { label: 'Dernier passage', cell: (c) => h('span', { class: 'muted' }, ago(c.lastSeenAt)) },
      { label: '', class: 'actions', cell: (c) => (isAdmin ? h('div', { class: 'row-actions' },
        h('button', { class: 'btn btn-ghost btn-sm', onclick: (e) => { e.stopPropagation(); onRecharge(c); } }, icon('plus'), 'Recharger'),
        h('button', { class: 'icon-btn', title: 'Modifier', 'aria-label': 'Modifier', onclick: (e) => { e.stopPropagation(); onEdit(c); } }, icon('edit')))
        : null) },
    ],
  });
}

// The card as a physical MIFARE card + its last visits and payments.
export function cardDetail(card, clientName, visits, payments, { onClose }) {
  const plastic = h('div', { class: `mifare ${card.status.toLowerCase()}` },
    h('div', { class: 'mifare-top' }, h('span', { class: 'mifare-brand' }, 'SMART PARKING'), h('span', { class: 'mifare-chip' })),
    h('div', { class: 'mifare-uid mono' }, card.uid),
    h('div', { class: 'mifare-bottom' },
      h('div', {}, h('small', {}, 'TITULAIRE'), h('strong', {}, clientName || 'Non attribuée')),
      h('div', {}, h('small', {}, 'SOLDE'), h('strong', {}, money(card.balance)))));

  const visitRows = Array.isArray(visits) ? table({
    rows: visits, empty: 'Aucune visite.',
    columns: [
      { label: 'Entrée', cell: (v) => dateTime(v.entryAt) },
      { label: 'Statut', cell: (v) => badge(v.status, v.status === 'CLOSED' ? 'green' : v.status === 'OPEN' ? 'blue' : 'red') },
      { label: 'Durée', cell: (v) => duration(v.durationSec) },
      { label: 'Prix', class: 'num', cell: (v) => (v.charged ? money(v.charged) : v.reason || '—') },
    ],
  }) : h('p', { class: 'muted' }, 'visit-service indisponible.');

  const payRows = Array.isArray(payments) ? table({
    rows: payments, empty: 'Aucun paiement.',
    columns: [
      { label: 'Date', cell: (p) => dateTime(p.createdAt) },
      { label: 'Type', cell: (p) => badge(p.type === 'RECHARGE' ? 'Recharge' : 'Débit', p.type === 'RECHARGE' ? 'green' : 'red') },
      { label: 'Montant', class: 'num', cell: (p) => h('span', { class: p.type === 'RECHARGE' ? 'amount-plus' : 'amount-minus' }, `${p.type === 'RECHARGE' ? '+' : '−'} ${money(p.amount)}`) },
    ],
  }) : h('p', { class: 'muted' }, 'payment-service indisponible.');

  return h('section', { class: 'panel panel-pad detail' },
    h('div', { class: 'panel-head' }, h('h2', {}, `Carte ${card.uid}`),
      h('button', { class: 'icon-btn', 'aria-label': 'Fermer', onclick: onClose }, icon('close'))),
    h('div', { class: 'card-detail' }, plastic,
      h('div', { class: 'kv' },
        h('div', {}, h('span', {}, 'Statut'), h('strong', {}, LABEL[card.status])),
        h('div', {}, h('span', {}, 'Libellé'), h('strong', {}, card.label || '—')),
        h('div', {}, h('span', {}, 'Dernier passage'), h('strong', {}, dateTime(card.lastSeenAt))),
        h('div', {}, h('span', {}, 'Créée le'), h('strong', {}, dateTime(card.createdAt))))),
    h('div', { class: 'grid-2' },
      h('div', {}, h('h2', { style: 'margin-bottom:10px' }, 'Dernières visites'), visitRows),
      h('div', {}, h('h2', { style: 'margin-bottom:10px' }, 'Derniers paiements'), payRows)));
}

const clientOptions = (clients) => [{ value: '', label: '— Non attribuée —' }, ...clients.map((c) => ({ value: c.id, label: c.fullName }))];

export const newCardFields = (clients) => [
  { name: 'uid', label: 'UID de la carte', required: true, placeholder: 'A3:4F:19:C2', hint: 'Lu sur la page « Lecteur RFID » ou sur le moniteur série.' },
  { name: 'clientId', label: 'Client', type: 'select', options: clientOptions(clients) },
  { name: 'label', label: 'Libellé', maxlength: 60, placeholder: 'Carte principale' },
  { name: 'balance', label: 'Solde de départ (DT)', type: 'number', min: 0, max: 500, step: 0.5, value: 0 },
];

export const editCardFields = (card, clients) => [
  { name: 'clientId', label: 'Client', type: 'select', options: clientOptions(clients), value: card.clientId || '' },
  { name: 'label', label: 'Libellé', maxlength: 60, value: card.label },
  { name: 'status', label: 'Statut', type: 'select', value: card.status, options: STATUSES.map((s) => ({ value: s, label: LABEL[s] })) },
];

export const rechargeFields = () => [
  { name: 'amount', label: 'Montant (DT)', type: 'number', min: 0.5, max: 500, step: 0.5, value: 10, required: true },
];
