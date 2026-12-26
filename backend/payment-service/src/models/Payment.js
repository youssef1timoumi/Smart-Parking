// M · Payment: audit trail of every balance movement (RECHARGE / DEBIT). Never changes a balance itself.
const { mongoose } = require('../db');

const TYPES = ['RECHARGE', 'DEBIT'];

const paymentSchema = new mongoose.Schema({
  eventId: { type: String, required: true, unique: true },   // the same event received twice is stored once
  type: { type: String, enum: TYPES, required: true },
  uid: { type: String, required: true, index: true },
  clientId: { type: String, default: null },
  amount: { type: Number, required: true, min: 0 },
  balanceAfter: { type: Number, default: null },
  source: { type: String, default: null },                   // card-service, visit-service (later: stripe)
  reference: { type: String, default: null },                // visitId for a DEBIT, admin email for a RECHARGE
}, { timestamps: true });

paymentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
module.exports.TYPES = TYPES;
