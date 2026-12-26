// V · staff accounts.
import { h, icon, table, badge, ago } from '/shared/layout.js';
import { ROLES } from './users.model.js';

export function usersTable(rows, meId, { onEdit, onDelete }) {
  return table({
    rows,
    empty: 'Aucun utilisateur.',
    columns: [
      { label: 'Nom', cell: (u) => h('div', { class: 'cell-main' }, h('strong', {}, u.name, u.id === meId ? ' (vous)' : ''), h('small', {}, u.email)) },
      { label: 'Rôle', cell: (u) => badge(u.role, u.role === 'ADMIN' ? 'amber' : 'blue') },
      { label: 'Statut', cell: (u) => (u.active ? badge('Actif', 'green') : badge('Désactivé', 'neutral')) },
      { label: 'Dernière connexion', cell: (u) => h('span', { class: 'muted' }, ago(u.lastLoginAt)) },
      { label: '', class: 'actions', cell: (u) => h('div', { class: 'row-actions' },
        h('button', { class: 'icon-btn', title: 'Modifier', 'aria-label': 'Modifier', onclick: () => onEdit(u) }, icon('edit')),
        u.id !== meId ? h('button', { class: 'icon-btn danger', title: 'Supprimer', 'aria-label': 'Supprimer', onclick: () => onDelete(u) }, icon('trash')) : null) },
    ],
  });
}

const roleOptions = ROLES.map((r) => ({ value: r, label: r === 'ADMIN' ? 'ADMIN · tous les droits' : 'AGENT · lecture seule' }));

export const newUserFields = () => [
  { name: 'name', label: 'Nom', required: true, maxlength: 80 },
  { name: 'email', label: 'E-mail', type: 'email', required: true, maxlength: 120 },
  { name: 'password', label: 'Mot de passe', type: 'password', required: true, minlength: 8, autocomplete: 'new-password', hint: '8 caractères minimum, stocké haché (bcrypt).' },
  { name: 'role', label: 'Rôle', type: 'select', value: 'AGENT', options: roleOptions },
];

export const editUserFields = (u, isMe) => [
  { name: 'name', label: 'Nom', required: true, maxlength: 80, value: u.name },
  ...(isMe ? [] : [{ name: 'role', label: 'Rôle', type: 'select', value: u.role, options: roleOptions }]),
  { name: 'password', label: 'Nouveau mot de passe', type: 'password', minlength: 8, autocomplete: 'new-password', hint: 'Laisser vide pour ne pas le changer.' },
  ...(isMe ? [] : [{ name: 'active', label: 'Compte actif', type: 'checkbox', value: u.active }]),
];
