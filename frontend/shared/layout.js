// Shared · page frame (sidebar, header), auth guard, DOM helper, icons, modal, toast, formatters.
// Every entity page does:   const main = mountLayout({ page: 'cards', title: 'Cartes', ... });
import { session } from './api.js';

/* ---------- DOM helper: h('button', { class: 'btn', onclick }, 'Text', child) ---------- */
// Builds real nodes (text is never parsed as HTML, so API data cannot inject markup).
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const c of children.flat(Infinity)) {
    if (c === undefined || c === null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

/* ---------- icons (one sprite, stroke icons, currentColor) ---------- */
const ICONS = {
  overview: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 19.5a6.5 6.5 0 0 1 13 0"/><path d="M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 19.5a6.5 6.5 0 0 0-3-5.5"/>',
  clients: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>',
  cards: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>',
  visits: '<path d="M5 16.5V12l1.8-4.6A2 2 0 0 1 8.7 6h6.6a2 2 0 0 1 1.9 1.4L19 12v4.5"/><path d="M3.5 16.5h17M5 12h14M6 16.5v2M18 16.5v2"/>',
  payments: '<path d="M4 7.5V18a1.5 1.5 0 0 0 1.5 1.5h14V9H5.5A1.5 1.5 0 0 1 4 7.5Zm0 0A1.5 1.5 0 0 1 5.5 6H17V9"/><circle cx="16" cy="14.2" r="1"/>',
  devices: '<rect x="4" y="4" width="16" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="M8 10h.01M11 10h5"/>',
  logout: '<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M10 16.5 5.5 12 10 7.5M5.5 12H15"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.5A1.5 1.5 0 0 0 8.5 21h7a1.5 1.5 0 0 0 1.5-1.5L18 7M9 7V4.5h6V7"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16"/><path d="M20 20v-4h-4"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  coins: '<ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/><path d="M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  alert: '<path d="M12 3.8 2.8 19.5h18.4L12 3.8Z"/><path d="M12 10v4.2M12 17v.2"/>',
  arrowIn: '<path d="M10 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20H10"/><path d="M14 16.5 18.5 12 14 7.5M18.5 12H9"/>',
  arrowOut: '<path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14"/><path d="M10 16.5 5.5 12 10 7.5M5.5 12H15"/>',
  ban: '<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>',
  server: '<rect x="4" y="4" width="16" height="7" rx="2"/><rect x="4" y="13" width="16" height="7" rx="2"/><path d="M8 7.5h.01M8 16.5h.01"/>',
  signal: '<path d="M5 18.5v-3M9.7 18.5v-6M14.3 18.5V9M19 18.5v-12"/>',
};

export function icon(name, cls = '') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', `icon ${cls}`.trim());
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICONS[name] || '';                  // static strings above, never API data
  return svg;
}

/* ---------- navigation: one entry per entity, with the student who owns it ---------- */
export const NAV = [
  { page: 'overview', href: '/overview/', label: 'Vue d\'ensemble', icon: 'overview', service: 'api-gateway', owner: 'Arij Abidi' },
  { page: 'clients', href: '/clients/', label: 'Clients', icon: 'clients', service: 'client-service', owner: 'Med Mohamed Ammari' },
  { page: 'cards', href: '/cards/', label: 'Cartes', icon: 'cards', service: 'card-service', owner: 'Ali Sandli' },
  { page: 'visits', href: '/visits/', label: 'Visites', icon: 'visits', service: 'visit-service', owner: 'Asitou Diakite' },
  { page: 'payments', href: '/payments/', label: 'Paiements', icon: 'payments', service: 'payment-service', owner: 'Med Omar Selmi' },
  { page: 'devices', href: '/devices/', label: 'Bornes ESP32', icon: 'devices', service: 'device-service', owner: 'Youssef Timoumi' },
  { page: 'users', href: '/auth/users.html', label: 'Utilisateurs', icon: 'users', service: 'auth-service', owner: 'Arij Abidi', adminOnly: true },
];

/* ---------- page frame ---------- */
// Redirects to login without a token. Returns { main, actions } to render into.
export function mountLayout({ page, title, subtitle }) {
  if (!session.token) {
    location.href = `/auth/login.html?next=${encodeURIComponent(location.pathname + location.search)}`;
    throw new Error('not logged in');
  }
  const user = session.user || {};
  const entry = NAV.find((n) => n.page === page);
  document.title = `${title} · Smart Parking`;

  const nav = h('nav', { class: 'side-nav', 'aria-label': 'Navigation' },
    NAV.filter((n) => !n.adminOnly || session.isAdmin).map((n) =>
      h('a', { href: n.href, class: n.page === page ? 'is-active' : '', 'aria-current': n.page === page ? 'page' : null },
        icon(n.icon), h('span', {}, n.label))));

  const sidebar = h('aside', { class: 'sidebar' },
    h('a', { class: 'brand', href: '/overview/' },
      h('span', { class: 'brand-mark' }, 'P'),
      h('span', { class: 'brand-text' }, h('strong', {}, 'Smart Parking'), h('small', {}, 'Console microservices'))),
    nav,
    h('div', { class: 'side-user' },
      h('span', { class: 'avatar' }, (user.name || '?').slice(0, 1).toUpperCase()),
      h('span', { class: 'side-user-text' }, h('strong', {}, user.name || ''), h('small', {}, user.role || '')),
      h('button', { class: 'icon-btn', type: 'button', title: 'Se déconnecter', 'aria-label': 'Se déconnecter',
        onclick: () => { session.clear(); location.href = '/auth/login.html'; } }, icon('logout'))));

  const actions = h('div', { class: 'page-actions' });
  const main = h('main', { class: 'main' },
    h('header', { class: 'page-head' },
      h('div', {},
        entry ? h('span', { class: 'service-chip' }, icon('server'), entry.service, h('em', {}, entry.owner)) : null,
        h('h1', {}, title),
        subtitle ? h('p', { class: 'page-sub' }, subtitle) : null),
      actions));

  document.body.replaceChildren(h('div', { class: 'shell' }, sidebar, main), h('div', { class: 'toasts', 'aria-live': 'polite' }));
  return { main, actions };
}

/* ---------- toast ---------- */
export function toast(message, type = 'ok') {
  const box = document.querySelector('.toasts') || document.body.appendChild(h('div', { class: 'toasts' }));
  const t = h('div', { class: `toast toast-${type}`, role: type === 'error' ? 'alert' : 'status' },
    icon(type === 'error' ? 'alert' : 'check'), h('span', {}, message));
  box.append(t);
  setTimeout(() => { t.classList.add('is-leaving'); setTimeout(() => t.remove(), 300); }, 3800);
}

/* ---------- modal form ---------- */
// fields: [{ name, label, type: 'text'|'email'|'number'|'password'|'select'|'textarea'|'checkbox', options, value, required, ... }]
// onSubmit(values) may throw an ApiError: its message is shown in the dialog and the dialog stays open.
export function openForm({ title, fields, submitLabel = 'Enregistrer', onSubmit, danger = false, description }) {
  const error = h('p', { class: 'form-error', role: 'alert', hidden: true });
  const inputs = {};
  const rows = fields.map((f) => {
    const id = `f-${f.name}`;
    let input;
    if (f.type === 'select') {
      input = h('select', { id, name: f.name, required: f.required },
        (f.options || []).map((o) => h('option', { value: o.value, selected: String(o.value) === String(f.value ?? '') }, o.label)));
    } else if (f.type === 'textarea') {
      input = h('textarea', { id, name: f.name, rows: 3, maxlength: f.maxlength, placeholder: f.placeholder });
      input.value = f.value ?? '';
    } else if (f.type === 'checkbox') {
      input = h('input', { id, name: f.name, type: 'checkbox', checked: !!f.value });
      inputs[f.name] = input;
      return h('label', { class: 'check-row', for: id }, input, h('span', {}, f.label));
    } else {
      input = h('input', { id, name: f.name, type: f.type || 'text', required: f.required, placeholder: f.placeholder,
        min: f.min, max: f.max, step: f.step, minlength: f.minlength, maxlength: f.maxlength, autocomplete: f.autocomplete || 'off' });
      input.value = f.value ?? '';
    }
    inputs[f.name] = input;
    return h('label', { class: 'field', for: id }, h('span', {}, f.label), input, f.hint ? h('small', {}, f.hint) : null);
  });

  const submit = h('button', { class: `btn ${danger ? 'btn-danger' : 'btn-primary'}`, type: 'submit' }, submitLabel);
  const form = h('form', { class: 'modal-card', novalidate: false },
    h('header', { class: 'modal-head' }, h('h2', {}, title),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Fermer', onclick: () => close() }, icon('close'))),
    description ? h('p', { class: 'modal-desc' }, description) : null,
    h('div', { class: 'modal-body' }, rows, error),
    h('footer', { class: 'modal-foot' },
      h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => close() }, 'Annuler'), submit));

  const overlay = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, form);
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  function close() { overlay.remove(); document.removeEventListener('keydown', onKey); }
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', onKey);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const values = {};
    for (const f of fields) {
      const el = inputs[f.name];
      if (f.type === 'checkbox') values[f.name] = el.checked;
      else if (f.type === 'number') values[f.name] = el.value === '' ? undefined : Number(el.value);
      else values[f.name] = el.value.trim();
    }
    submit.disabled = true;
    error.hidden = true;
    try {
      await onSubmit(values);
      close();
    } catch (err) {
      error.textContent = err.message || 'Erreur';
      error.hidden = false;
    } finally {
      submit.disabled = false;
    }
  });

  document.body.append(overlay);
  setTimeout(() => (form.querySelector('input:not([type=checkbox]), select, textarea') || submit).focus(), 30);
  return close;
}

export function confirmAction({ title, message, confirmLabel = 'Confirmer', onConfirm }) {
  return openForm({ title, description: message, fields: [], submitLabel: confirmLabel, danger: true, onSubmit: onConfirm });
}

/* ---------- small view pieces ---------- */
export function badge(text, tone = 'neutral') {
  return h('span', { class: `badge badge-${tone}` }, text);
}

export function stat({ label, value, sub, tone = '', iconName }) {
  return h('div', { class: `stat ${tone}` },
    h('div', { class: 'stat-top' }, h('span', {}, label), iconName ? icon(iconName) : null),
    h('strong', {}, value),
    sub ? h('small', {}, sub) : null);
}

// columns: [{ label, cell: (row) => node|string, class }]
export function table({ columns, rows, empty = 'Aucun élément.', onRowClick }) {
  if (!rows.length) return h('div', { class: 'empty' }, empty);
  return h('div', { class: 'table-wrap' },
    h('table', { class: 'table' },
      h('thead', {}, h('tr', {}, columns.map((c) => h('th', { class: c.class }, c.label)))),
      h('tbody', {}, rows.map((r) => h('tr', { class: onRowClick ? 'is-clickable' : '', onclick: onRowClick ? () => onRowClick(r) : null },
        columns.map((c) => h('td', { class: c.class, 'data-label': c.label }, c.cell(r))))))));
}

export function errorBox(err, retry) {
  return h('div', { class: 'error-box', role: 'alert' }, icon('alert'),
    h('div', {}, h('strong', {}, err.status === 503 ? 'Service indisponible' : 'Erreur'), h('p', {}, err.message)),
    retry ? h('button', { class: 'btn btn-ghost', type: 'button', onclick: retry }, icon('refresh'), 'Réessayer') : null);
}

export const loading = () => h('div', { class: 'loading' }, h('span', { class: 'spinner' }), 'Chargement…');

/* ---------- formatters ---------- */
export const money = (n) => `${(Number(n) || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DT`;
export const dateTime = (d) => (d ? new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—');
export function duration(sec) {
  if (sec === null || sec === undefined) return '—';
  const s = Math.round(sec);
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ${s % 60 ? `${s % 60} s` : ''}`.trim();
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}
export function ago(d) {
  if (!d) return 'jamais';
  const s = Math.round((Date.now() - new Date(d)) / 1000);
  if (s < 5) return 'à l\'instant';
  if (s < 60) return `il y a ${s} s`;
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  return dateTime(d);
}
