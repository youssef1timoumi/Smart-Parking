// C · Payments page: totals + filtered history.
import { mountLayout, h, icon, loading, errorBox } from '/shared/layout.js';
import * as model from './payments.model.js';
import * as view from './payments.view.js';

const { main, actions } = mountLayout({ page: 'payments', title: 'Paiements', subtitle: 'Recharges et débits, écrits à partir des événements RabbitMQ.' });
const state = { type: '', uid: new URLSearchParams(location.search).get('uid') || '' };
const stats = h('div');
const content = h('div');

actions.append(h('button', { class: 'btn btn-ghost', onclick: () => load() }, icon('refresh'), 'Actualiser'));
main.append(stats,
  view.toolbar({ ...state,
    onFilter: (t) => { state.type = t; load(); },
    onSearch: (u) => { state.uid = u.trim(); load(); } }),
  content);

async function load() {
  content.replaceChildren(loading());
  try {
    const [sum, items] = await Promise.all([model.summary(), model.listPayments(state)]);
    stats.replaceChildren(view.totals(sum));
    content.replaceChildren(view.paymentsTable(items));
  } catch (err) {
    stats.replaceChildren();
    content.replaceChildren(errorBox(err, load));
  }
}

load();
