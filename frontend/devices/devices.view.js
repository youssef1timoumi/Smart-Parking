// V · ESP32 gates: online state, signal, hardware self-test.
import { h, icon, table, badge, ago, stat } from '/shared/layout.js';
import { TYPES } from './devices.model.js';

const TYPE_LABEL = { GATE: 'Borne', SENSOR: 'Capteur', OTHER: 'Autre' };

export function summary(devices) {
  const online = devices.filter((d) => d.online).length;
  return h('div', { class: 'stats' },
    stat({ label: 'Appareils', value: devices.length, iconName: 'devices' }),
    stat({ label: 'En ligne', value: online, tone: 'green', iconName: 'signal' }),
    stat({ label: 'Hors ligne', value: devices.length - online, tone: devices.length - online ? 'red' : '', sub: 'pas de heartbeat depuis 20 s', iconName: 'alert' }));
}

function uptime(ms) {
  if (!Number.isFinite(ms)) return '—';
  const m = Math.floor(ms / 60000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

function signal(rssi) {
  if (!Number.isFinite(rssi)) return h('span', { class: 'muted' }, '—');
  const tone = rssi > -60 ? 'green' : rssi > -75 ? 'amber' : 'red';
  return badge(`${rssi} dBm`, tone);
}

// hardware: { lcd: 1, rfid: 1, servo1: 0, ... } from the firmware self-test
function hardware(hw) {
  const entries = Object.entries(hw || {});
  if (!entries.length) return h('span', { class: 'muted' }, '—');
  return h('div', { class: 'hw-chips' }, entries.map(([k, v]) => badge(k.toUpperCase(), v ? 'green' : 'red')));
}

export function devicesTable(rows, { isAdmin, onEdit, onDelete }) {
  return table({
    rows,
    empty: 'Aucun appareil. Une borne apparaît ici dès son premier heartbeat (POST /api/devices/:id/heartbeat).',
    columns: [
      { label: 'Appareil', cell: (d) => h('div', { class: 'cell-main' }, h('strong', {}, d.name), h('small', { class: 'mono' }, `${d.deviceId} · ${TYPE_LABEL[d.type] || d.type}`)) },
      { label: 'État', cell: (d) => (d.online ? badge('En ligne', 'green') : badge('Hors ligne', 'red')) },
      { label: 'Signal', cell: (d) => signal(d.rssi) },
      { label: 'Adresse IP', cell: (d) => h('span', { class: 'mono' }, d.ip || '—') },
      { label: 'Firmware', cell: (d) => h('span', { class: 'mono muted' }, d.firmware || '—') },
      { label: 'Uptime', cell: (d) => uptime(d.uptimeMs) },
      { label: 'Matériel', cell: (d) => hardware(d.hardware) },
      { label: 'Vu', cell: (d) => h('span', { class: 'muted' }, ago(d.lastSeenAt)) },
      { label: '', class: 'actions', cell: (d) => (isAdmin ? h('div', { class: 'row-actions' },
        h('button', { class: 'icon-btn', title: 'Renommer', 'aria-label': 'Renommer', onclick: () => onEdit(d) }, icon('edit')),
        h('button', { class: 'icon-btn danger', title: 'Oublier', 'aria-label': 'Oublier', onclick: () => onDelete(d) }, icon('trash'))) : null) },
    ],
  });
}

export const deviceFields = (d) => [
  { name: 'name', label: 'Nom', maxlength: 80, value: d.name, required: true },
  { name: 'type', label: 'Type', type: 'select', value: d.type, options: TYPES.map((t) => ({ value: t, label: TYPE_LABEL[t] })) },
];
