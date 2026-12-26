// M · Card: an RFID badge with its balance and status. Unique index on uid (the gate looks it up on every tap).
const { mongoose } = require('../db');

const STATUSES = ['ACTIVE', 'BLOCKED', 'EXPIRED'];
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

// "0b69ac8e" / "0B-69-AC-8E" -> "0B:69:AC:8E"; null if it is not an even hex string of 8-20 digits.
function normalizeUid(raw) {
  const hex = String(raw || '').replace(/[^0-9a-fA-F]/g, '').toUpperCase();
  if (hex.length < 8 || hex.length > 20 || hex.length % 2) return null;
  return hex.match(/../g).join(':');
}

const cardSchema = new mongoose.Schema({
  uid: { type: String, required: true, unique: true, trim: true },
  clientId: { type: String, default: null, index: true },
  label: { type: String, trim: true, maxlength: 60 },
  balance: { type: Number, default: 0, min: [0, 'Le solde ne peut pas être négatif.'], set: round2 },
  status: { type: String, enum: STATUSES, default: 'ACTIVE' },
  lastSeenAt: { type: Date, default: null },
}, { timestamps: true });

module.exports = mongoose.model('Card', cardSchema);
Object.assign(module.exports, { STATUSES, normalizeUid, round2 });
