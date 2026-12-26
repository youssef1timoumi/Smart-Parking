// V · what a Device looks like in an API response.
const toDevice = (d) => ({
  deviceId: d.deviceId,
  name: d.name || d.deviceId,
  type: d.type,
  ip: d.ip,
  rssi: d.rssi,
  firmware: d.firmware,
  uptimeMs: d.uptimeMs,
  hardware: d.hardware || {},
  online: d.online,
  lastSeenAt: d.lastSeenAt,
  secondsSinceSeen: d.lastSeenAt ? Math.round((Date.now() - new Date(d.lastSeenAt)) / 1000) : null,
  heartbeats: d.heartbeats,
});

module.exports = { toDevice };
