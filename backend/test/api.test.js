// End-to-end API test for the RFID gate flow.
// Starts the real server on a spare port with a throw-away SQLite DB, then plays
// what the ESP32 does when a MIFARE card is tapped: entry -> code -> exit -> bill.
//
//   cd backend && npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const PORT = 3999;
const BASE = `http://127.0.0.1:${PORT}`;
const ADMIN_PASSWORD = 'test-password';
const SIM_KEY = 'test-sim-key';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'smart-parking-test-'));
let server;
let token;

async function api(method, route, body, auth) {
  const res = await fetch(BASE + route, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

before(async () => {
  server = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1',
      DB_PATH: path.join(tmp, 'test.db'), ADMIN_SEED_PASSWORD: ADMIN_PASSWORD, SIM_KEY },
    stdio: 'ignore',
  });
  for (let i = 0; i < 50; i++) {            // wait up to 5 s for the server
    try { if ((await fetch(BASE + '/api/health')).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('server did not start');
});

after(() => {
  server?.kill();
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* DB file may still be locked on Windows */ }
});

test('health check answers', async () => {
  const r = await api('GET', '/api/health');
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
});

test('ESP32 heartbeat is accepted', async () => {
  const r = await api('POST', '/api/ping', { device: 'esp32-test', ip: '10.0.0.2', rssi: -60, uptimeMs: 1000 });
  assert.equal(r.body.ok, true);
});

test('an unknown card is refused (no barrier)', async () => {
  const r = await api('POST', '/api/access', { device: 'esp32-test', uid: 'DE:AD:BE:EF' });
  assert.equal(r.body.allow, false);
  assert.equal(r.body.reason, 'unknown');
});

test('admin endpoints need a login', async () => {
  const r = await api('POST', '/api/cards', { uid: '11:22:33:44', owner: 'Nobody', balance: 5 });
  assert.equal(r.status, 401);
});

test('wrong admin password is rejected, right one gives a token', async () => {
  const bad = await api('POST', '/api/login', { username: 'reiner', password: 'nope' });
  assert.equal(bad.status, 401);
  const ok = await api('POST', '/api/login', { username: 'reiner', password: ADMIN_PASSWORD });
  assert.equal(ok.body.ok, true);
  token = ok.body.token;
});

test('admin registers a card with an owner and a balance', async () => {
  const r = await api('POST', '/api/cards', { uid: '0b69ac8e', owner: 'Test Driver', balance: 20 }, token);
  assert.equal(r.body.ok, true);
  assert.equal(r.body.card.uid, '0B:69:AC:8E');      // UIDs are normalised
});

test('a registered card without balance is refused', async () => {
  await api('POST', '/api/cards', { uid: 'AA:BB:CC:DD', owner: 'No Money', balance: 0 }, token);
  const r = await api('POST', '/api/access', { device: 'esp32-test', uid: 'AA:BB:CC:DD' });
  assert.equal(r.body.allow, false);
});

let code;
test('first tap = ENTRY with a 6-digit code for the LCD', async () => {
  const r = await api('POST', '/api/access', { device: 'esp32-test', uid: '0B:69:AC:8E' });
  assert.equal(r.body.allow, true);
  assert.equal(r.body.action, 'ENTRY');
  assert.match(r.body.code, /^\d{6}$/);
  code = r.body.code;
});

test('the code can be claimed (app mode) and the ESP32 sees it', async () => {
  const before = await api('GET', `/api/gate-status?code=${code}`);
  assert.equal(before.body.found, true);
  assert.equal(before.body.claimed, false);
  const claim = await api('POST', '/api/gate/claim', { code });
  assert.equal(claim.body.claimed, true);
  const afterClaim = await api('GET', `/api/gate-status?code=${code}`);
  assert.equal(afterClaim.body.claimed, true);
});

test('second tap = EXIT with duration and cost', async () => {
  const r = await api('POST', '/api/access', { device: 'esp32-test', uid: '0B:69:AC:8E' });
  assert.equal(r.body.allow, true);
  assert.equal(r.body.action, 'EXIT');
  assert.equal(typeof r.body.durationSec, 'number');
  assert.equal(typeof r.body.cost, 'number');
  assert.equal(r.body.mode, 'app');
});

test('the stay shows up in the parking journal', async () => {
  const r = await api('GET', '/api/stays');
  assert.ok(Array.isArray(r.body));
  const stay = r.body.find((row) => row.uid === '0B:69:AC:8E' && row.result === 'exit');
  assert.ok(stay, 'closed visit is listed');
  assert.ok(r.body.some((row) => row.uid === 'DE:AD:BE:EF' && row.result === 'denied'), 'denied tap is listed');
});

test('a blocked card is refused', async () => {
  const b = await api('POST', '/api/cards/0B:69:AC:8E/block', {}, token);
  assert.equal(b.body.card.status, 'BLOCKED');
  const r = await api('POST', '/api/access', { device: 'esp32-test', uid: '0B:69:AC:8E' });
  assert.equal(r.body.allow, false);
});

/* ---- virtual gate (simulator.js) ---------------------------------------- */
const SIM = { 'x-sim-key': SIM_KEY };
async function call(method, route, body, headers = {}) {
  const res = await fetch(BASE + route, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, body: await res.json() };
}

test('the virtual gate needs its key or an admin login', async () => {
  assert.equal((await call('POST', '/api/sim/scan')).status, 401);
  assert.equal((await call('POST', '/api/sim/scan', {}, { 'x-sim-key': 'wrong' })).status, 401);
  assert.equal((await api('GET', '/api/sim', null, token)).status, 200);
});

test('it stays off while the real ESP32 is online', async () => {
  await api('POST', '/api/ping', { device: 'esp32-test', rssi: -60, uptimeMs: 1000 });
  assert.equal((await call('POST', '/api/sim/slots', { place1: true }, SIM)).status, 409);
  await new Promise((r) => setTimeout(r, 15500));          // the real gate goes offline
});

test('scan -> code -> phone session -> plan -> parked -> quit, seen by the dashboard', async () => {
  await call('POST', '/api/sim/reset', null, SIM);
  const scan = (await call('POST', '/api/sim/scan', {}, SIM)).body;
  assert.equal(scan.action, 'ENTRY');
  assert.match(scan.code, /^\d{6}$/);
  assert.equal(scan.codeValideSec, 120);

  const status = (await api('GET', '/api/status')).body;
  assert.equal(status.cardReads[0].uid, scan.uid, 'last scanned card on the dashboard');
  assert.ok(status.devices.some((d) => d.device_id === 'simulateur' && d.online));
  const etat = (await api('GET', '/api/etat')).body;
  assert.equal(etat.capteurs, 'ok');
  assert.ok(etat.fenetreCodeSec > 100, 'the phone countdown follows the longer window');

  const login = await api('POST', '/api/login', { code: scan.code });
  assert.equal(login.status, 200);
  assert.equal(login.body.solde, 20);
  const sid = { 'X-Session-Id': login.body.sessionId };
  assert.equal((await call('POST', '/api/session/plan', { minutes: 60 }, sid)).status, 200);
  await call('POST', '/api/sim/slots', { place1: true }, SIM);
  assert.equal((await api('GET', '/api/state')).body.slots[0].occupied, true);

  const out = await call('POST', '/api/sortie', {}, sid);
  assert.equal(out.status, 200);
  assert.equal(out.body.barriere, 'ouverture');
  await new Promise((r) => setTimeout(r, 2300));            // next slot report picks the exit up
  assert.equal((await api('GET', '/api/state')).body.barrierExit, true);
  assert.equal((await call('GET', '/api/session', null, sid)).status, 410);
});

test('admin edits show on the next scan, second tap = exit', async () => {
  await call('POST', '/api/sim/reset', null, SIM);
  await api('POST', '/api/cards/04:5A:C3:7E', { owner: 'Nom Modifié', balance: 33 }, token);
  const scan = (await call('POST', '/api/sim/scan', {}, SIM)).body;
  assert.equal(scan.owner, 'Nom Modifié');
  assert.equal((await api('POST', '/api/login', { code: scan.code })).body.solde, 33);
  assert.equal((await call('POST', '/api/sim/scan', {}, SIM)).body.action, 'EXIT');
});

test('stop removes the fake device', async () => {
  assert.equal((await call('POST', '/api/sim/stop', null, SIM)).body.running, false);
  const status = (await api('GET', '/api/status')).body;
  assert.ok(!status.devices.some((d) => d.device_id === 'simulateur'));
  assert.equal((await api('GET', '/api/state')).body.sensorsLive, false);
});

test('10 wrong admin passwords lock the login', async () => {
  let r;
  for (let i = 0; i < 11; i++) r = await api('POST', '/api/login', { username: 'reiner', password: 'nope' });
  assert.equal(r.status, 429);
});
