// C · payment history (read-only over HTTP: payments are written by the RabbitMQ consumer).
const Payment = require('../models/Payment');
const { toPayment, toSummary } = require('../views/payment.view');
const { ApiError } = require('../middleware/errors');

function filterFrom(query) {
  const filter = {};
  if (query.type) filter.type = String(query.type).toUpperCase();
  if (query.uid) filter.uid = String(query.uid).toUpperCase();
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to) filter.createdAt.$lte = new Date(query.to);
  }
  return filter;
}
const limitOf = (q) => Math.min(500, Math.max(1, Number(q.limit) || 50));

async function listPayments(req, res) {
  const items = await Payment.find(filterFrom(req.query)).sort({ createdAt: -1 }).limit(limitOf(req.query));
  res.json(items.map(toPayment));
}

async function getPayment(req, res) {
  const p = await Payment.findById(req.params.id);
  if (!p) throw new ApiError(404, 'PAYMENT_NOT_FOUND', 'Paiement introuvable.');
  res.json(toPayment(p));
}

async function listCardPayments(req, res) {
  const filter = { ...filterFrom(req.query), uid: String(req.params.uid).toUpperCase() };
  const items = await Payment.find(filter).sort({ createdAt: -1 }).limit(limitOf(req.query));
  res.json(items.map(toPayment));
}

async function summary(req, res) {
  const rows = await Payment.aggregate([
    { $match: filterFrom(req.query) },
    { $group: { _id: '$type', count: { $sum: 1 }, total: { $sum: '$amount' } } },
  ]);
  res.json(toSummary(rows));
}

module.exports = { listPayments, getPayment, listCardPayments, summary };
