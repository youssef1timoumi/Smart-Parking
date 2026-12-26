// Virtual gate: plays the ESP32 from Postman, so the dashboard and the mobile app can be shown
// without the hardware. It uses the SAME functions as the real device routes (scan decision,
// heartbeat, slot report), so what works here works with the real gate.
//
// Protected: header "x-sim-key" (SIM_KEY in backend/.env.server) or an admin login.
// It never runs next to the real ESP32: while the real gate is online, the fake heartbeat stops.
const crypto = require('crypto');

const SIM_DEVICE = 'simulateur';
const SIM_CODE_WINDOW_MS = 120000;     // 2 min to read the code in Postman and type it on the phone
const DEMO_CARD = { uid: '04:5A:C3:7E', owner: 'Carte Démo', balance: 20 };
const TICK_MS = 2000;
const DEFAULT_MINUTES = 60;
const MAX_MINUTES = 240;

function createSimulator(ctx) {
  const { db, nowIso, normUid, decideAccess, applyPing, applySlots, isAdmin, forgetCard } = ctx;
  const SIM_KEY = process.env.SIM_KEY || '';
  const state = { until: 0, startedAt: 0, timer: null, place1: false, place2: false, rain: false };

  const running = () => !!state.timer;
  const realGateOnline = () => db.getDevices().some((d) => d.device_id !== SIM_DEVICE
    && Date.now() - Date.parse(d.last_seen) < ctx.onlineWindowMs);

  function tick() {
    if (Date.now() > state.until || realGateOnline()) return stop();
    applyPing({ device: SIM_DEVICE, ip: '127.0.0.1', rssi: -48, uptimeMs: Date.now() - state.startedAt,
      lcd: 1, rfid: 1, servo1: 1, servo2: 1 });
    // The reply may carry an app "Quit parking" -> exit barrier, exactly like the ESP32.
    applySlots({
      slots: [{ id: 1, occupied: state.place1, cm: state.place1 ? 6 : 120 },
              { id: 2, occupied: state.place2, cm: state.place2 ? 6 : 120 }],
      rain: state.rain, water: state.rain ? 2600 : 0,
    });
  }
  function start(minutes = DEFAULT_MINUTES) {
    const m = Math.min(MAX_MINUTES, Math.max(1, Number(minutes) || DEFAULT_MINUTES));
    state.until = Date.now() + m * 60000;
    if (!state.timer) {
      state.startedAt = Date.now();
      state.timer = setInterval(tick, TICK_MS);
      state.timer.unref();
    }
    tick();
  }
  function stop() {
    clearInterval(state.timer);
    Object.assign(state, { timer: null, until: 0, place1: false, place2: false, rain: false });
    ctx.clearSensors();
    db.removeDevice(SIM_DEVICE);
  }

  function ensureDemoCard() {
    return db.getCard(DEMO_CARD.uid)
      || db.createCard({ ...DEMO_CARD, status: 'ACTIVE', at: nowIso() });
  }
  function resetDemoCard() {
    ensureDemoCard();
    const open = db.getOpenVisit(DEMO_CARD.uid);
    if (open) db.closeVisit({ id: open.id, exitAt: nowIso(), durationSec: 0, price: 0 });
    forgetCard(DEMO_CARD.uid);
    return db.updateCard(DEMO_CARD.uid, { owner: DEMO_CARD.owner, balance: DEMO_CARD.balance, status: 'ACTIVE', at: nowIso() });
  }

  function view() {
    return {
      ok: true, running: running(), device: SIM_DEVICE, realGateOnline: realGateOnline(),
      until: running() ? new Date(state.until).toISOString() : null,
      place1: state.place1, place2: state.place2, rain: state.rain, demoCard: ensureDemoCard(),
    };
  }

  function requireSim(req, res, next) {
    const given = Buffer.from(String(req.get('x-sim-key') || ''));
    const expected = Buffer.from(SIM_KEY);
    const keyOk = SIM_KEY.length > 0 && given.length === expected.length && crypto.timingSafeEqual(given, expected);
    if (keyOk || isAdmin(req)) return next();
    return res.status(401).json({ ok: false, error: 'Clé x-sim-key absente ou invalide (ou connexion admin requise).' });
  }

  function mount(app) {
    app.get('/api/sim', requireSim, (req, res) => res.json(view()));

    // The one request of the demo: tap a card at the (virtual) gate.
    app.post('/api/sim/scan', requireSim, (req, res) => {
      const body = req.body || {};
      const uid = body.uid ? normUid(body.uid) : DEMO_CARD.uid;
      if (!uid) return res.status(400).json({ ok: false, error: 'uid invalide (ex. 04:5A:C3:7E)' });
      ensureDemoCard();
      if (!realGateOnline()) start();
      const r = decideAccess({ device: SIM_DEVICE, uid, type: 'MIFARE 1K', codeWindowMs: SIM_CODE_WINDOW_MS });
      if (r.action === 'ENTRY') {
        r.codeValideSec = SIM_CODE_WINDOW_MS / 1000;
        r.suite = `Sur le téléphone : /app, « J'ai mon code », ${r.code}`;
      } else if (r.action === 'EXIT') {
        Object.assign(state, { place1: false, place2: false });
        if (running()) tick();
      }
      res.json(r);
    });

    // Cars and rain, as the HC-SR04 and water sensors would report them.
    app.post('/api/sim/slots', requireSim, (req, res) => {
      if (realGateOnline()) return res.status(409).json({ ok: false, error: 'La vraie borne est en ligne : ses capteurs font foi.' });
      for (const k of ['place1', 'place2', 'rain']) {
        const v = (req.body || {})[k];
        if (v === undefined) continue;
        if (typeof v !== 'boolean') return res.status(400).json({ ok: false, error: `${k} : true ou false attendu.` });
        state[k] = v;
      }
      start();
      res.json(view());
    });

    // Demo card back to its first state (name, 20 DT, ACTIVE, no car inside).
    app.post('/api/sim/reset', requireSim, (req, res) => {
      resetDemoCard();
      Object.assign(state, { place1: false, place2: false, rain: false });
      if (running()) tick();
      res.json(view());
    });

    app.post('/api/sim/stop', requireSim, (req, res) => { if (running()) stop(); res.json(view()); });
  }

  // A crash or a redeploy leaves the fake device behind: drop it at startup.
  db.removeDevice(SIM_DEVICE);
  return { mount };
}

module.exports = { createSimulator };
