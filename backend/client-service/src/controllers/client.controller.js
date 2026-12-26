// C · clients. A client's cards come from card-service over HTTP (never from card_db).
const config = require('../config');
const Client = require('../models/Client');
const { toClient, toClientWithCards, toClientList } = require('../views/client.view');
const { ApiError } = require('../middleware/errors');
const { callService } = require('../utils/serviceClient');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function findOr404(id) {
  const client = await Client.findById(id);
  if (!client) throw new ApiError(404, 'CLIENT_NOT_FOUND', 'Client introuvable.');
  return client;
}

async function cardsOf(clientId) {
  try {
    const { status, data } = await callService(config.cardServiceUrl, `/api/cards?clientId=${encodeURIComponent(clientId)}`, { name: 'card-service' });
    return status === 200 && Array.isArray(data) ? data : null;
  } catch {
    return null;   // card-service down: still show the client
  }
}

async function listClients(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const filter = {};
  if (req.query.active !== undefined) filter.active = req.query.active === 'true';
  if (req.query.q) {
    const rx = new RegExp(escapeRegex(String(req.query.q).trim()), 'i');
    filter.$or = [{ firstName: rx }, { lastName: rx }, { email: rx }, { phone: rx }];
  }
  const [items, total] = await Promise.all([
    Client.find(filter).sort({ lastName: 1, firstName: 1 }).skip((page - 1) * limit).limit(limit),
    Client.countDocuments(filter),
  ]);
  res.json(toClientList(items, total, page, limit));
}

async function getClient(req, res) {
  const client = await findOr404(req.params.id);
  res.json(toClientWithCards(client, await cardsOf(client._id)));
}

async function createClient(req, res) {
  const { firstName, lastName, email, phone, notes } = req.body;
  if (email && await Client.exists({ email: email.toLowerCase().trim() })) throw new ApiError(409, 'EMAIL_TAKEN', 'Cet email est déjà utilisé.');
  const client = await Client.create({ firstName, lastName, email: email || undefined, phone, notes });
  res.status(201).json(toClient(client));
}

async function updateClient(req, res) {
  const client = await findOr404(req.params.id);
  for (const f of ['firstName', 'lastName', 'email', 'phone', 'notes', 'active']) {
    if (req.body[f] !== undefined) client[f] = req.body[f] === '' ? undefined : req.body[f];
  }
  if (client.email && await Client.exists({ email: client.email, _id: { $ne: client._id } })) {
    throw new ApiError(409, 'EMAIL_TAKEN', 'Cet email est déjà utilisé.');
  }
  await client.save();
  res.json(toClient(client));
}

// Deactivate (keep the history); refused while the client still has an ACTIVE card.
async function deleteClient(req, res) {
  const client = await findOr404(req.params.id);
  const cards = await cardsOf(client._id);
  if (cards === null) throw new ApiError(503, 'CARD_SERVICE_UNAVAILABLE', 'Impossible de vérifier les cartes du client.');
  if (cards.some((c) => c.status === 'ACTIVE')) throw new ApiError(409, 'CLIENT_HAS_CARDS', 'Le client a encore des cartes actives.');
  client.active = false;
  await client.save();
  res.json(toClient(client));
}

module.exports = { listClients, getClient, createClient, updateClient, deleteClient };
