// device-service: every 10 s, a device silent for OFFLINE_AFTER_SEC goes offline and device.offline
// is published once (the next heartbeat brings it back online).
const config = require('./config');
const Device = require('./models/Device');
const { publish } = require('./events');

async function markOffline() {
  const limit = new Date(Date.now() - config.offlineAfterSec * 1000);
  const stale = await Device.find({ online: true, lastSeenAt: { $lt: limit } });
  for (const d of stale) {
    const r = await Device.updateOne({ _id: d._id, online: true, lastSeenAt: d.lastSeenAt }, { $set: { online: false } });
    if (r.modifiedCount) {
      publish('device.offline', { deviceId: d.deviceId, lastSeenAt: d.lastSeenAt });
      console.log(`[device] ${d.deviceId} offline (last seen ${d.lastSeenAt.toISOString()})`);
    }
  }
}

module.exports = async function startup() {
  await Device.init();
  setInterval(() => markOffline().catch((e) => console.error('[device] watcher', e.message)), 10000).unref();
};
module.exports.markOffline = markOffline;
