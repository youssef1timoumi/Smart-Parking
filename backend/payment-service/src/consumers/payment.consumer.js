// RabbitMQ consumer: turns card.recharged into a RECHARGE and visit.closed into a DEBIT.
// The message is acknowledged only after it is saved; a duplicate eventId is ignored (idempotent).
const Payment = require('../models/Payment');
const { subscribe } = require('../events');

async function record(type, e, reference) {
  if (!(Number(e.amount) > 0)) return;              // a free stay (0 DT) is not a payment
  try {
    await Payment.create({
      eventId: e.eventId, type, uid: e.uid, clientId: e.clientId || null, amount: Number(e.amount),
      balanceAfter: e.balanceAfter ?? null, source: e.source || null, reference,
    });
    console.log(`[payment] ${type} ${e.uid} ${e.amount} DT`);
  } catch (err) {
    if (err.code === 11000) return;                  // already recorded (redelivery)
    throw err;
  }
}

async function handle(key, e) {
  if (key === 'card.recharged') return record('RECHARGE', e, e.by || null);
  if (key === 'visit.closed') return record('DEBIT', e, e.visitId || null);
}

module.exports = () => subscribe('payment.queue', ['card.recharged', 'visit.closed'], handle);
module.exports.handle = handle;
