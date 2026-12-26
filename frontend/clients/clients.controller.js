// C · Clients page: state (search, filter, page), loading, and the actions.
import { session } from '/shared/api.js';
import { mountLayout, h, icon, openForm, confirmAction, toast, loading, errorBox } from '/shared/layout.js';
import * as model from './clients.model.js';
import * as view from './clients.view.js';

const { main, actions } = mountLayout({ page: 'clients', title: 'Clients', subtitle: 'Les conducteurs abonnés et leurs cartes.' });
const state = { q: '', active: '', page: 1, limit: 15 };
const content = h('div');
const detail = h('div');

if (session.isAdmin) {
  actions.append(h('button', { class: 'btn btn-primary', onclick: create }, icon('plus'), 'Nouveau client'));
}
main.append(
  view.toolbar({ q: state.q, active: state.active,
    onSearch: (q) => { state.q = q; state.page = 1; load(); },
    onFilter: (a) => { state.active = a; state.page = 1; load(); } }),
  content, detail);

async function load() {
  content.replaceChildren(loading());
  try {
    const data = await model.listClients(state);
    content.replaceChildren(
      view.clientsTable(data.items, { isAdmin: session.isAdmin, onOpen: open, onEdit: edit, onDelete: remove }),
      view.pager(data, (p) => { state.page = p; load(); }));
  } catch (err) {
    content.replaceChildren(errorBox(err, load));
  }
}

async function open(c) {
  detail.replaceChildren(loading());
  try {
    const full = await model.getClient(c.id);
    detail.replaceChildren(view.clientDetail(full, { onClose: () => detail.replaceChildren() }));
    detail.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    detail.replaceChildren(errorBox(err));
  }
}

function create() {
  openForm({ title: 'Nouveau client', fields: view.clientFields(), submitLabel: 'Créer',
    onSubmit: async (v) => { const c = await model.createClient(model.clean(v)); toast(`Client ${c.fullName} créé`); load(); } });
}

function edit(c) {
  openForm({ title: `Modifier ${c.fullName}`, fields: view.clientFields(c),
    onSubmit: async (v) => { await model.updateClient(c.id, model.clean(v)); toast('Client mis à jour'); load(); } });
}

function remove(c) {
  confirmAction({ title: 'Désactiver ce client ?', confirmLabel: 'Désactiver',
    message: `${c.fullName} ne pourra plus recevoir de carte. Refusé tant qu'une de ses cartes est active.`,
    onConfirm: async () => { await model.deleteClient(c.id); toast('Client désactivé'); load(); detail.replaceChildren(); } });
}

load();
