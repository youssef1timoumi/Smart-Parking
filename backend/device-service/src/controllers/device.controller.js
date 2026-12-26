// C · devices: heartbeat from the ESP32, supervision for the dashboard.
const Device = require('../models/Device');
const { toDevice } = require('../views/device.view');
const { ApiError } = require('../middleware/errors');
const { publish } = require('../events');

const DEVICE_ID = /^[A-Za-z0-9._-]{1,60}$/;

async function findOr404(id) {
  const d = await Device.findOne({ deviceId: id });
  if (!d) throw new ApiError(404, 'DEVICE_NOT_FOUND', 'Appareil introuvable.');
  return d;
}

// The device is created on its first heartbeat; coming back online publishes device.online.
async function heartbeat(req, res) {
  const deviceId = req.params.id;
  if (!DEVICE_ID.test(deviceId)) throw new ApiError(400, 'INVALID_DEVICE_ID', 'Identifiant d\'appareil invalide.');
  const { ip, rssi, firmware, uptimeMs, hardware, type, name } = req.body || {};
  const set = { online: true, lastSeenAt: new Date(), ip: ip || req.ip || null };
  if (Number.isFinite(rssi)) set.rssi = rssi;
  if (Number.isFinite(uptimeMs)) set.uptimeMs = uptimeMs;
  if (typeof firmware === 'string') set.firmware = firmware.slice(0, 40);
  if (hardware && typeof hardware === 'object') set.hardware = hardware;
  const before = await Device.findOneAndUpdate(
    { deviceId },
    { $set: set, $inc: { heartbeats: 1 }, $setOnInsert: { type: Device.TYPES.includes(type) ? type : 'GATE', name: name || deviceId } },
    { upsert: true, new: false },
  );
  if (!before || !before.online) publish('device.online', { deviceId, lastSeenAt: set.lastSeenAt });
  res.json({ ok: true, serverTime: new Date().toISOString() });
}

async function listDevices(req, res) {
  const devices = await Device.find().sort({ deviceId: 1 });
  res.json(devices.map(toDevice));
}

async function getDevice(req, res) {
  res.json(toDevice(await findOr404(req.params.id)));
}

async function updateDevice(req, res) {
  const d = await findOr404(req.params.id);
  if (req.body.name !== undefined) d.name = req.body.name;
  if (req.body.type !== undefined) d.type = req.body.type;
  await d.save();
  res.json(toDevice(d));
}

async function deleteDevice(req, res) {
  const d = await findOr404(req.params.id);
  await d.deleteOne();
  res.status(204).end();
}

module.exports = { heartbeat, listDevices, getDevice, updateDevice, deleteDevice };
