// V · how clients are drawn.
import { h, icon, table, badge, money, ago, dateTime } from '/shared/layout.js';

export function toolbar({ q, onSearch, onFilter, active }) {
  let timer;
  return h('div', { class: 'toolbar' },
    h('label', { class: 'search' }, icon('search'),
      h('input', { type: 'search', placeholder: 'Nom, e-mail, téléphone…', value: q, 'aria-label': 'Rechercher',
        oninput: (e) => { clearTimeout(timer); timer = setTimeout(() => onSearch(e.target.value), 250); } })),
    h('select', { 'aria-label': 'Statut', onchange: (e) => onFilter(e.target.value) },
      [['', 'Tous'], ['true', 'Actifs'], ['false', 'Désactivés']].map(([v, l]) => h('option', { value: v, selected: v === active }, l))));
}

export function clientsTable(rows, { isAdmin, onOpen, onEdit, onDelete }) {
  return table({
    rows,
    empty: 'Aucun client. Créez le premier avec « Nouveau client ».',
    onRowClick: onOpen,
    columns: [
      { label: 'Client', cell: (c) => h('div', { class: 'cell-main' }, h('strong', {}, c.fullName), h('small', {}, c.email || '—')) },
      { label: 'Téléphone', cell: (c) => c.phone || h('span', { class: 'muted' }, '—') },
      { label: 'Statut', cell: (c) => (c.active ? badge('Actif', 'green') : badge('Désactivé', 'neutral')) },
      { label: 'Créé', cell: (c) => h('span', { class: 'muted' }, ago(c.createdAt)) },
      { label: '', class: 'actions', cell: (c) => (isAdmin ? h('div', { class: 'row-actions' },
        h('button', { class: 'icon-btn', title: 'Modifier', 'aria-label': 'Modifier', onclick: (e) => { e.stopPropagation(); onEdit(c); } }, icon('edit')),
        c.active ? h('button', { class: 'icon-btn danger', title: 'Désactiver', 'aria-label': 'Désactiver', onclick: (e) => { e.stopPropagation(); onDelete(c); } }, icon('ban')) : null)
        : null) },
    ],
  });
}

export function pager({ page, limit, total }, onPage) {
  const pages = Math.max(1, Math.ceil(total / limit));
  return h('div', { class: 'pager' },
    h('span', {}, `${total} client${total > 1 ? 's' : ''} · page ${page}/${pages}`),
    h('button', { class: 'btn btn-ghost btn-sm', disabled: page <= 1, onclick: () => onPage(page - 1) }, 'Précédent'),
    h('button', { class: 'btn btn-ghost btn-sm', disabled: page >= pages, onclick: () => onPage(page + 1) }, 'Suivant'));
}

// Detail: the client and its cards (client-service asks card-service).
export function clientDetail(c, { onClose }) {
  const cards = c.cardsUnavailable
    ? h('p', { class: 'muted' }, 'card-service indisponible : les cartes ne peuvent pas être affichées.')
    : table({
      rows: c.cards || [],
      empty: 'Aucune carte attribuée à ce client.',
      columns: [
        { label: 'UID', cell: (k) => h('a', { class: 'mono', href: `/cards/?uid=${encodeURIComponent(k.uid)}` }, k.uid) },
        { label: 'Libellé', cell: (k) => k.label || '—' },
        { label: 'Statut', cell: (k) => badge(k.status, k.status === 'ACTIVE' ? 'green' : 'red') },
        { label: 'Solde', class: 'num', cell: (k) => money(k.balance) },
      ],
    });
  return h('section', { class: 'panel panel-pad detail' },
    h('div', { class: 'panel-head' }, h('h2', {}, c.fullName),
      h('button', { class: 'icon-btn', 'aria-label': 'Fermer', onclick: onClose }, icon('close'))),
    h('div', { class: 'kv' },
      h('div', {}, h('span', {}, 'E-mail'), h('strong', {}, c.email || '—')),
      h('div', {}, h('span', {}, 'Téléphone'), h('strong', {}, c.phone || '—')),
      h('div', {}, h('span', {}, 'Statut'), h('strong', {}, c.active ? 'Actif' : 'Désactivé')),
      h('div', {}, h('span', {}, 'Créé le'), h('strong', {}, dateTime(c.createdAt)))),
    c.notes ? h('p', { class: 'muted', style: 'margin-top:12px' }, c.notes) : null,
    h('h2', { style: 'margin:18px 0 10px' }, 'Cartes'),
    cards);
}

export const clientFields = (c = {}) => [
  { name: 'firstName', label: 'Prénom', required: true, maxlength: 60, value: c.firstName },
  { name: 'lastName', label: 'Nom', required: true, maxlength: 60, value: c.lastName },
  { name: 'email', label: 'E-mail', type: 'email', maxlength: 120, value: c.email },
  { name: 'phone', label: 'Téléphone', maxlength: 20, placeholder: '+216 20 123 456', value: c.phone },
  { name: 'notes', label: 'Notes', type: 'textarea', maxlength: 500, value: c.notes },
  ...(c.id ? [{ name: 'active', label: 'Client actif', type: 'checkbox', value: c.active }] : []),
];
