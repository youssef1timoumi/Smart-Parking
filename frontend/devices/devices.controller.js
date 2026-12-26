// C · Devices page: live list (5 s), rename, forget.
import { session } from '/shared/api.js';
import { mountLayout, h, openForm, confirmAction, toast, loading, errorBox } from '/shared/layout.js';
import * as model from './devices.model.js';
import * as view from './devices.view.js';

const { main } = mountLayout({ page: 'devices', title: 'Bornes ESP32', subtitle: 'Supervision des appareils : heartbeat, signal Wi-Fi et auto-test du matériel.' });
const stats = h('div');
const content = h('div');
let timer;
main.append(stats, content);

async function load(showSpinner = false) {
  if (showSpinner) content.replaceChildren(loading());
  try {
    const devices = await model.listDevices();
    stats.replaceChildren(view.summary(devices));
    content.replaceChildren(view.devicesTable(devices, { isAdmin: session.isAdmin, onEdit: edit, onDelete: remove }));
  } catch (err) {
    content.replaceChildren(errorBox(err, () => load(true)));
  }
  clearTimeout(timer);
  timer = setTimeout(load, 5000);
}

function edit(d) {
  openForm({ title: `Renommer ${d.deviceId}`, fields: view.deviceFields(d),
    onSubmit: async (v) => { await model.updateDevice(d.deviceId, v); toast('Appareil mis à jour'); load(); } });
}

function remove(d) {
  confirmAction({ title: 'Oublier cet appareil ?', confirmLabel: 'Oublier',
    message: `${d.name} disparaît de la liste. S'il envoie encore des heartbeats, il réapparaîtra.`,
    onConfirm: async () => { await model.deleteDevice(d.deviceId); toast('Appareil supprimé'); load(); } });
}

load(true);
