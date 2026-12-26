// V · totals and the payment history.
import { h, icon, table, badge, money, dateTime, stat } from '/shared/layout.js';

export function totals(s) {
  return h('div', { class: 'stats' },
    stat({ label: 'Recharges', value: money(s.recharges.total), sub: `${s.recharges.count} opération${s.recharges.count > 1 ? 's' : ''}`, tone: 'green', iconName: 'plus' }),
    stat({ label: 'Débits (stationnement)', value: money(s.debits.total), sub: `${s.debits.count} sortie${s.debits.count > 1 ? 's' : ''}`, tone: 'red', iconName: 'visits' }),
    stat({ label: 'Solde net', value: money(s.net), sub: 'recharges − débits', tone: 'accent', iconName: 'coins' }));
}

export function toolbar({ type, uid, onFilter, onSearch }) {
  let timer;
  return h('div', { class: 'toolbar' },
    h('label', { class: 'search' }, icon('search'),
      h('input', { type: 'search', placeholder: 'UID de la carte', value: uid, 'aria-label': 'UID',
        oninput: (e) => { clearTimeout(timer); timer = setTimeout(() => onSearch(e.target.value), 300); } })),
    h('select', { 'aria-label': 'Type', onchange: (e) => onFilter(e.target.value) },
      [['', 'Tous les types'], ['RECHARGE', 'Recharges'], ['DEBIT', 'Débits']].map(([v, l]) => h('option', { value: v, selected: v === type }, l))));
}

const SOURCE = { 'card-service': 'Recharge admin', 'visit-service': 'Sortie borne', stripe: 'Stripe' };

export function paymentsTable(rows) {
  return table({
    rows,
    empty: 'Aucun paiement. Rechargez une carte : la recharge arrive ici par RabbitMQ.',
    columns: [
      { label: 'Date', cell: (p) => dateTime(p.createdAt) },
      { label: 'Type', cell: (p) => badge(p.type === 'RECHARGE' ? 'Recharge' : 'Débit', p.type === 'RECHARGE' ? 'green' : 'red') },
      { label: 'Carte', cell: (p) => h('a', { class: 'mono', href: `/cards/?uid=${encodeURIComponent(p.uid)}` }, p.uid) },
      { label: 'Source', cell: (p) => h('span', { class: 'muted' }, SOURCE[p.source] || (p.type === 'RECHARGE' ? 'Recharge admin' : 'Sortie borne')) },
      { label: 'Montant', class: 'num', cell: (p) => h('span', { class: p.type === 'RECHARGE' ? 'amount-plus' : 'amount-minus' }, `${p.type === 'RECHARGE' ? '+' : '−'} ${money(p.amount)}`) },
      { label: 'Solde après', class: 'num', cell: (p) => (p.balanceAfter === null || p.balanceAfter === undefined ? '—' : money(p.balanceAfter)) },
    ],
  });
}
