// M · Visit: one stay in the parking (entry -> exit, with its price), or a refused tap (DENIED).
const { mongoose } = require('../db');

const STATUSES = ['OPEN', 'CLOSED', 'DENIED'];

const visitSchema = new mongoose.Schema({
  uid: { type: String, required: true },
  clientId: { type: String, default: null },
  deviceId: { type: String, default: null },
  status: { type: String, enum: STATUSES, required: true },
  entryAt: { type: Date, required: true },
  exitAt: { type: Date, default: null },
  durationSec: { type: Number, default: null },
  price: { type: Number, default: null },
  charged: { type: Number, default: null },
  reason: { type: String, default: null },        // why it was DENIED
}, { timestamps: true });

visitSchema.index({ uid: 1, status: 1 });            // "does this card have an OPEN visit?" on every tap
// At most ONE open visit per card, even if two taps arrive at the same moment.
visitSchema.index({ uid: 1 }, { unique: true, partialFilterExpression: { status: 'OPEN' }, name: 'one_open_visit_per_card' });
visitSchema.index({ entryAt: -1 });

module.exports = mongoose.model('Visit', visitSchema);
module.exports.STATUSES = STATUSES;
