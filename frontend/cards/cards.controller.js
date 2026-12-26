// C · Cards page: filter, create, assign, block, recharge, card detail with its history.
import { session } from '/shared/api.js';
import { mountLayout, h, icon, openForm, toast, loading, errorBox, money } from '/shared/layout.js';
import * as model from './cards.model.js';
import * as view from './cards.view.js';

const { main, actions } = mountLayout({ page: 'cards', title: 'Cartes', subtitle: 'Les cartes RFID, leur titulaire et leur solde.' });
const params = new URLSearchParams(location.search);
const state = { status: '', uid: (params.get('uid') || '').toUpperCase(), cards: [], clients: { map: new Map(), list: [] } };
const stats = h('div');
const content = h('div');
const detail = h('div');

if (session.isAdmin) actions.append(h('button', { class: 'btn btn-primary', onclick: create }, icon('plus'), 'Nouvelle carte'));
main.append(stats,
  view.toolbar({ status: state.status, uid: state.uid,
    onFilter: (s) => { state.status = s; load(); },
    onSearch: (u) => { state.uid = u.trim().toUpperCase(); render(); } }),
  content, detail);

async function load() {
  content.replaceChildren(loading());
  try {
    const [cards, clients] = await Promise.all([model.listCards({ status: state.status }), model.clientNames()]);
    Object.assign(state, { cards, clients });
    render();
    if (state.uid && cards.some((c) => c.uid === state.uid)) open(cards.find((c) => c.uid === state.uid));
  } catch (err) {
    content.replaceChildren(errorBox(err, load));
  }
}

function render() {
  const rows = state.uid ? state.cards.filter((c) => c.uid.replace(/:/g, '').includes(state.uid.replace(/:/g, ''))) : state.cards;
  stats.replaceChildren(view.summary(state.cards));
  content.replaceChildren(view.cardsTable(rows, state.clients.map,
    { isAdmin: session.isAdmin, onOpen: open, onEdit: edit, onRecharge: recharge }));
}

async function open(card) {
  detail.replaceChildren(loading());
  const [visits, payments] = await Promise.all([
    model.cardVisits(card.uid).catch(() => null),
    model.cardPayments(card.uid).catch(() => null),
  ]);
  detail.replaceChildren(view.cardDetail(card, state.clients.map.get(card.clientId), visits, payments,
    { onClose: () => detail.replaceChildren() }));
  detail.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function create() {
  openForm({ title: 'Nouvelle carte', fields: view.newCardFields(state.clients.list), submitLabel: 'Créer',
    onSubmit: async (v) => {
      const body = { uid: v.uid, balance: v.balance || 0 };
      if (v.clientId) body.clientId = v.clientId;
      if (v.label) body.label = v.label;
      const card = await model.createCard(body);
      toast(`Carte ${card.uid} créée`);
      load();
    } });
}

function edit(card) {
  openForm({ title: `Modifier ${card.uid}`, fields: view.editCardFields(card, state.clients.list),
    onSubmit: async (v) => {
      await model.updateCard(card.uid, { clientId: v.clientId, label: v.label, status: v.status });
      toast('Carte mise à jour');
      load();
    } });
}

function recharge(card) {
  openForm({ title: `Recharger ${card.uid}`, description: `Solde actuel : ${money(card.balance)}. La recharge est publiée sur RabbitMQ et apparaît dans les paiements.`,
    fields: view.rechargeFields(), submitLabel: 'Recharger',
    onSubmit: async ({ amount }) => {
      const c = await model.rechargeCard(card.uid, amount);
      toast(`Nouveau solde : ${money(c.balance)}`);
      load();
    } });
}

load();
