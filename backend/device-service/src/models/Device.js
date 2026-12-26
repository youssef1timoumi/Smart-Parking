// M · Device: an ESP32 gate or a sensor, known from its heartbeats.
const { mongoose } = require('../db');

const TYPES = ['GATE', 'SENSOR', 'OTHER'];

const deviceSchema = new mongoose.Schema({
  deviceId: { type: String, required: true, unique: true, trim: true, maxlength: 60 },
  name: { type: String, trim: true, maxlength: 80 },
  type: { type: String, enum: TYPES, default: 'GATE' },
  ip: { type: String, default: null },
  rssi: { type: Number, default: null },
  firmware: { type: String, default: null },
  uptimeMs: { type: Number, default: null },
  hardware: { type: mongoose.Schema.Types.Mixed, default: {} },   // { lcd, rfid, servo1, servo2 } (1 = detected)
  online: { type: Boolean, default: false },
  lastSeenAt: { type: Date, default: null },
  heartbeats: { type: Number, default: 0 },
}, { timestamps: true, minimize: false });

deviceSchema.index({ online: 1, lastSeenAt: 1 });

module.exports = mongoose.model('Device', deviceSchema);
module.exports.TYPES = TYPES;
