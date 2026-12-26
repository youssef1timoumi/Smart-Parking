// C · POST /api/access : the ESP32 gate sends the badge UID, we answer "allowed / refused".
//  1. read the card from card-service (HTTP, never card_db)
//  2. the card has an OPEN visit -> EXIT: price, debit in card-service, close, publish visit.closed
//  3. otherwise -> ENTRY, only for an ACTIVE card that has a client and a balance > 0
// Every refusal is kept (status DENIED) for the journal.
const config = require('../config');
const Visit = require('../models/Visit');
const { priceFor } = require('../utils/pricing');
const { toDenied, toEntry, toExit } = require('../views/visit.view');
const { ApiError } = require('../middleware/errors');
const { callService } = require('../utils/serviceClient');
const { publish } = require('../events');

const normalizeUid = (raw) => {
  const hex = String(raw || '').replace(/[^0-9a-fA-F]/g, '').toUpperCase();
  return hex.length >= 8 && hex.length <= 20 && hex.length % 2 === 0 ? hex.match(/../g).join(':') : null;
};
const cardApi = (path, opts) => callService(config.cardServiceUrl, path, { name: 'card-service', ...opts });

async function deny(res, uid, deviceId, reason, clientId = null) {
  await Visit.create({ uid, deviceId, clientId, status: 'DENIED', entryAt: new Date(), reason });
  console.log(`[access] DENY ${uid} ${reason}`);
  return res.json(toDenied(uid, reason));
}

async function access(req, res) {
  const uid = normalizeUid(req.body.uid);
  if (!uid) throw new ApiError(400, 'INVALID_UID', 'UID invalide.');
  const deviceId = req.body.deviceId || req.body.device || null;

  const { status, data: card } = await cardApi(`/api/cards/${encodeURIComponent(uid)}?touch=1`);
  if (status === 404) return deny(res, uid, deviceId, 'CARD_UNKNOWN');
  if (status !== 200) throw new ApiError(503, 'CARD_SERVICE_UNAVAILABLE', 'card-service ne répond pas.');

  const open = await Visit.findOne({ uid, status: 'OPEN' });
  if (open) {
    // EXIT: a car that is inside can always leave, even if its card was blocked meanwhile.
    const exitAt = new Date();
    const durationSec = Math.max(0, Math.round((exitAt - open.entryAt) / 1000));
    const price = priceFor(durationSec);
    const { status: ds, data: debit } = await cardApi(`/api/cards/${encodeURIComponent(uid)}/debit`, { method: 'PATCH', body: { amount: price } });
    if (ds !== 200) throw new ApiError(503, 'CARD_SERVICE_UNAVAILABLE', 'Débit impossible, réessayez.');
    Object.assign(open, { status: 'CLOSED', exitAt, durationSec, price, charged: debit.charged, deviceId: deviceId || open.deviceId });
    await open.save();
    publish('visit.closed', {
      visitId: String(open._id), uid, clientId: open.clientId, amount: debit.charged,
      balanceAfter: debit.balance, durationSec, price,
    });
    console.log(`[access] EXIT ${uid} ${durationSec}s price=${price} charged=${debit.charged}`);
    return res.json(toExit(open, debit));
  }

  if (card.status === 'BLOCKED') return deny(res, uid, deviceId, 'CARD_BLOCKED', card.clientId);
  if (card.status === 'EXPIRED') return deny(res, uid, deviceId, 'CARD_EXPIRED', card.clientId);
  if (!card.clientId) return deny(res, uid, deviceId, 'CARD_NOT_ASSIGNED');
  if (!(card.balance > 0)) return deny(res, uid, deviceId, 'INSUFFICIENT_BALANCE', card.clientId);

  let visit;
  try {
    visit = await Visit.create({ uid, clientId: card.clientId, deviceId, status: 'OPEN', entryAt: new Date() });
  } catch (e) {
    if (e.code === 11000) throw new ApiError(409, 'ALREADY_INSIDE', 'Cette carte est déjà entrée.');
    throw e;
  }
  console.log(`[access] ENTRY ${uid}`);
  res.json(toEntry(visit, card));
}

module.exports = { access };
