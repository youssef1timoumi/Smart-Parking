// C · cards: register, assign to a client, block, recharge (ADMIN) and debit (visit-service only).
const Card = require('../models/Card');
const { normalizeUid, round2 } = require('../models/Card');
const { toCard, toDebit } = require('../views/card.view');
const { ApiError } = require('../middleware/errors');
const { publish } = require('../events');

function uidOr400(raw) {
  const uid = normalizeUid(raw);
  if (!uid) throw new ApiError(400, 'INVALID_UID', 'UID invalide (hexadécimal, 8 à 20 chiffres).');
  return uid;
}

async function findOr404(raw) {
  const card = await Card.findOne({ uid: uidOr400(raw) });
  if (!card) throw new ApiError(404, 'CARD_NOT_FOUND', 'Carte introuvable.');
  return card;
}

async function listCards(req, res) {
  const filter = {};
  if (req.query.status) filter.status = String(req.query.status).toUpperCase();
  if (req.query.clientId) filter.clientId = String(req.query.clientId);
  const cards = await Card.find(filter).sort({ updatedAt: -1 }).limit(500);
  res.json(cards.map(toCard));
}

async function getCard(req, res) {
  const card = await findOr404(req.params.uid);
  if (req.service && req.query.touch === '1') {   // the gate just read it
    card.lastSeenAt = new Date();
    await card.save();
  }
  res.json(toCard(card));
}

async function createCard(req, res) {
  const uid = uidOr400(req.body.uid);
  if (await Card.exists({ uid })) throw new ApiError(409, 'CARD_EXISTS', 'Cette carte est déjà inscrite.');
  const card = await Card.create({
    uid, clientId: req.body.clientId || null, label: req.body.label, balance: req.body.balance || 0,
    status: req.body.status || 'ACTIVE',
  });
  if (card.balance > 0) publish('card.recharged', { uid, clientId: card.clientId, amount: card.balance, balanceAfter: card.balance, by: req.user.email });
  res.status(201).json(toCard(card));
}

async function updateCard(req, res) {
  const card = await findOr404(req.params.uid);
  for (const f of ['clientId', 'label', 'status']) {
    if (req.body[f] !== undefined) card[f] = req.body[f] === '' ? null : req.body[f];
  }
  await card.save();
  res.json(toCard(card));
}

async function rechargeCard(req, res) {
  const uid = uidOr400(req.params.uid);
  const amount = round2(req.body.amount);
  const card = await Card.findOneAndUpdate({ uid }, { $inc: { balance: amount } }, { new: true });
  if (!card) throw new ApiError(404, 'CARD_NOT_FOUND', 'Carte introuvable.');
  publish('card.recharged', { uid, clientId: card.clientId, amount, balanceAfter: card.balance, by: req.user.email });
  res.json(toCard(card));
}

// Atomic: one findOneAndUpdate per attempt, so two exits at the same time never lose a debit.
// The balance never goes below 0: we take at most what is left and report the shortfall.
async function debitCard(req, res) {
  const uid = uidOr400(req.params.uid);
  const requested = round2(req.body.amount);
  for (let attempt = 0; attempt < 3; attempt++) {
    const current = await Card.findOne({ uid });
    if (!current) throw new ApiError(404, 'CARD_NOT_FOUND', 'Carte introuvable.');
    const charged = round2(Math.min(requested, current.balance));
    const card = await Card.findOneAndUpdate(
      { uid, balance: current.balance },                  // only if nobody changed it meanwhile
      { $inc: { balance: -charged }, $set: { lastSeenAt: new Date() } },
      { new: true },
    );
    if (card) return res.json(toDebit(card, charged, requested));
  }
  throw new ApiError(409, 'CONCURRENT_UPDATE', 'Solde modifié en même temps, réessayez.');
}

module.exports = { listCards, getCard, createCard, updateCard, rechargeCard, debitCard };
