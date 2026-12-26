// V · visits for the dashboard, and the short access answer for the ESP32 gate
// (the firmware looks for the exact text "allow":true, so keep the JSON compact).
const toVisit = (v) => ({
  id: String(v._id),
  uid: v.uid,
  clientId: v.clientId,
  deviceId: v.deviceId,
  status: v.status,
  entryAt: v.entryAt,
  exitAt: v.exitAt,
  durationSec: v.durationSec,
  price: v.price,
  charged: v.charged,
  reason: v.reason,
});

const MESSAGES = {
  CARD_UNKNOWN: 'Carte inconnue',
  CARD_BLOCKED: 'Carte bloquée',
  CARD_EXPIRED: 'Carte expirée',
  CARD_NOT_ASSIGNED: 'Carte non attribuée',
  INSUFFICIENT_BALANCE: 'Solde insuffisant',
};

const toDenied = (uid, reason) => ({ allow: false, uid, error: reason, message: MESSAGES[reason] || reason });

const toEntry = (visit, card) => ({
  allow: true, action: 'ENTRY', uid: visit.uid, visitId: String(visit._id), balance: card.balance,
  message: 'Bienvenue',
});

const toExit = (visit, debit) => ({
  allow: true, action: 'EXIT', uid: visit.uid, visitId: String(visit._id),
  durationSec: visit.durationSec, price: visit.price, cost: visit.charged, charged: visit.charged,
  balance: debit.balance, message: `Sortie · ${visit.charged.toFixed(2)} DT`,
});

module.exports = { toVisit, toDenied, toEntry, toExit };
