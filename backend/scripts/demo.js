// End-to-end demo through the API gateway (what the dashboard, the app and the ESP32 do):
//   node scripts/demo.js
// Uses services/.env for ADMIN_EMAIL, ADMIN_PASSWORD and DEVICE_KEY. GATEWAY defaults to http://localhost:3000.
const fs = require('fs');
const path = require('path');

const env = {};
const envFile = path.join(__dirname, '..', '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2];
  }
}
const GATEWAY = process.env.GATEWAY || 'http://localhost:3000';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || env.ADMIN_PASSWORD;
const DEVICE_KEY = process.env.DEVICE_KEY || env.DEVICE_KEY;

let failures = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const step = (title) => console.log(`\n── ${title}`);
function check(label, ok, detail = '') {
  if (!ok) failures++;
  console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
}
async function api(method, url, { token, device, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (device) headers['x-device-key'] = DEVICE_KEY;
  const res = await fetch(GATEWAY + url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}

(async () => {
  const stamp = Date.now().toString(16).slice(-8).toUpperCase().padStart(8, '0');
  const uid = stamp.match(/../g).join(':');                      // a fresh card for every run

  step('1. Gateway + 6 microservices');
  const h = await api('GET', '/health');
  check('every service is up', h.status === 200, JSON.stringify(h.data.services));

  step('2. auth-service · login ADMIN (JWT)');
  const login = await api('POST', '/api/auth/login', { body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
  check('ADMIN login returns a JWT', login.status === 200 && !!login.data.token, `role ${login.data.user && login.data.user.role}`);
  const admin = login.data.token;
  const bad = await api('POST', '/api/auth/login', { body: { email: ADMIN_EMAIL, password: 'wrong-password' } });
  check('wrong password is refused', bad.status === 401, bad.data.error);
  check('no password hash in any answer', !JSON.stringify(login.data).includes('passwordHash'));

  step('3. auth-service · an AGENT account (read only)');
  const agentEmail = `agent.${stamp.toLowerCase()}@smartparking.local`;
  const created = await api('POST', '/api/users', { token: admin, body: { name: 'Agent Démo', email: agentEmail, password: 'agent-demo-123', role: 'AGENT' } });
  check('ADMIN creates an AGENT', created.status === 201, agentEmail);
  const agent = (await api('POST', '/api/auth/login', { body: { email: agentEmail, password: 'agent-demo-123' } })).data.token;
  const forbidden = await api('POST', '/api/clients', { token: agent, body: { firstName: 'X', lastName: 'Y' } });
  check('AGENT cannot create a client', forbidden.status === 403, forbidden.data.error);
  check('no token -> 401', (await api('GET', '/api/clients')).status === 401);

  step('4. client-service · a client');
  const client = await api('POST', '/api/clients', { token: admin, body: { firstName: 'Fati', lastName: 'Ben Salah', phone: '+216 20 123 456' } });
  check('client created', client.status === 201, client.data.fullName);
  const clientId = client.data.id;

  step('5. card-service · a card for this client (balance 0)');
  const card = await api('POST', '/api/cards', { token: admin, body: { uid: uid.replace(/:/g, '').toLowerCase(), clientId } });
  check('card created, UID normalised', card.status === 201 && card.data.uid === uid, card.data.uid);

  step('6. visit-service · the ESP32 taps cards (x-device-key)');
  const unknown = await api('POST', '/api/access', { device: true, body: { uid: 'DE:AD:BE:EF:00', deviceId: 'esp32-gate-1' } });
  check('unknown card refused', unknown.data.allow === false && unknown.data.error === 'CARD_UNKNOWN', unknown.data.error);
  const noMoney = await api('POST', '/api/access', { device: true, body: { uid, deviceId: 'esp32-gate-1' } });
  check('card with 0 DT refused', noMoney.data.allow === false && noMoney.data.error === 'INSUFFICIENT_BALANCE', noMoney.data.error);
  const noKey = await api('POST', '/api/access', { body: { uid } });
  check('no device key -> 401', noKey.status === 401, noKey.data.error);

  step('7. card-service · recharge 10 DT (publishes card.recharged)');
  const rech = await api('POST', `/api/cards/${uid}/recharge`, { token: admin, body: { amount: 10 } });
  check('balance is 10 DT', rech.status === 200 && rech.data.balance === 10, `${rech.data.balance} DT`);

  step('8. device-service · heartbeat from the gate');
  const hb = await api('POST', '/api/devices/esp32-gate-1/heartbeat', { device: true, body: { ip: '192.168.1.50', rssi: -52, firmware: 'final-1.0', hardware: { lcd: 1, rfid: 1, servo1: 1, servo2: 1 } } });
  check('heartbeat accepted', hb.status === 200);
  const devs = await api('GET', '/api/devices', { token: agent });
  const gate = Array.isArray(devs.data) && devs.data.find((d) => d.deviceId === 'esp32-gate-1');
  check('AGENT sees the gate online', !!gate && gate.online === true, gate ? `${gate.rssi} dBm` : '');

  step('9. visit-service · ENTRY then EXIT');
  const entry = await api('POST', '/api/access', { device: true, body: { uid, deviceId: 'esp32-gate-1' } });
  check('ENTRY allowed', entry.data.allow === true && entry.data.action === 'ENTRY', entry.data.message);
  await sleep(1500);
  const exit = await api('POST', '/api/access', { device: true, body: { uid, deviceId: 'esp32-gate-1' } });
  check('EXIT allowed and billed', exit.data.allow === true && exit.data.action === 'EXIT' && exit.data.charged > 0,
    `${exit.data.durationSec}s · ${exit.data.charged} DT · balance ${exit.data.balance} DT`);

  step('10. payment-service · history written from RabbitMQ events');
  let pays = [];
  for (let i = 0; i < 10 && pays.length < 2; i++) {                 // the consumer is asynchronous
    await sleep(500);
    pays = (await api('GET', `/api/cards/${uid}/payments`, { token: admin })).data;
  }
  check('RECHARGE recorded', Array.isArray(pays) && pays.some((p) => p.type === 'RECHARGE' && p.amount === 10));
  check('DEBIT recorded', Array.isArray(pays) && pays.some((p) => p.type === 'DEBIT' && p.amount === exit.data.charged));
  const sum = await api('GET', '/api/payments/summary', { token: admin });
  check('summary', sum.status === 200, `recharges ${sum.data.recharges && sum.data.recharges.total} DT, debits ${sum.data.debits && sum.data.debits.total} DT`);

  step('11. Journal and client view');
  const visits = (await api('GET', `/api/cards/${uid}/visits`, { token: agent })).data;
  check('journal: 1 CLOSED + 1 DENIED for this card', Array.isArray(visits)
    && visits.filter((v) => v.status === 'CLOSED').length === 1 && visits.filter((v) => v.status === 'DENIED').length === 1);
  const detail = await api('GET', `/api/clients/${clientId}`, { token: agent });
  check('client shows its card (client-service -> card-service)', detail.data.cards && detail.data.cards.some((c) => c.uid === uid));

  step('12. card-service · block the card');
  await api('PATCH', `/api/cards/${uid}`, { token: admin, body: { status: 'BLOCKED' } });
  const blocked = await api('POST', '/api/access', { device: true, body: { uid, deviceId: 'esp32-gate-1' } });
  check('blocked card refused', blocked.data.allow === false && blocked.data.error === 'CARD_BLOCKED', blocked.data.error);

  console.log(`\n${failures ? `${failures} check(s) FAILED` : 'All checks passed.'}`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error('\nDemo stopped:', e.message, `(is the gateway running on ${GATEWAY}?)`); process.exit(1); });
