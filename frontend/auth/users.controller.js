// C · Users page (ADMIN): create AGENT/ADMIN accounts, change role, disable, delete.
import { session } from '/shared/api.js';
import { mountLayout, h, icon, openForm, confirmAction, toast, loading, errorBox } from '/shared/layout.js';
import * as model from './users.model.js';
import * as view from './users.view.js';

const { main, actions } = mountLayout({ page: 'users', title: 'Utilisateurs', subtitle: 'Comptes du personnel : ADMIN (tous les droits) et AGENT (lecture seule).' });
const content = h('div');
main.append(content);
const meId = session.user?.id;

if (!session.isAdmin) {
  content.replaceChildren(errorBox({ message: 'Réservé aux administrateurs.' }));
} else {
  actions.append(h('button', { class: 'btn btn-primary', onclick: create }, icon('plus'), 'Nouvel utilisateur'));
  load();
}

async function load() {
  content.replaceChildren(loading());
  try {
    content.replaceChildren(view.usersTable(await model.listUsers(), meId, { onEdit: edit, onDelete: remove }));
  } catch (err) {
    content.replaceChildren(errorBox(err, load));
  }
}

function create() {
  openForm({ title: 'Nouvel utilisateur', fields: view.newUserFields(), submitLabel: 'Créer',
    onSubmit: async (v) => { const u = await model.createUser(v); toast(`Compte ${u.email} créé`); load(); } });
}

function edit(u) {
  const isMe = u.id === meId;
  openForm({ title: `Modifier ${u.name}`, fields: view.editUserFields(u, isMe),
    onSubmit: async (v) => {
      if (!v.password) delete v.password;
      await model.updateUser(u.id, v);
      toast('Utilisateur mis à jour');
      load();
    } });
}

function remove(u) {
  confirmAction({ title: 'Supprimer ce compte ?', confirmLabel: 'Supprimer',
    message: `${u.name} (${u.email}) ne pourra plus se connecter. Action définitive.`,
    onConfirm: async () => { await model.deleteUser(u.id); toast('Compte supprimé'); load(); } });
}
