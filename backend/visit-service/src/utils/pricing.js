// Price of a stay: every started block costs pricePerBlock (e.g. 1 DT per 30 min).
// 0 s -> 0, 1 s -> 1 block, 30 min -> 1 block, 31 min -> 2 blocks.
const config = require('../config');

function priceFor(durationSec, { pricePerBlock = config.pricePerBlock, blockMinutes = config.blockMinutes } = {}) {
  if (!(durationSec > 0)) return 0;
  const blocks = Math.ceil(durationSec / (blockMinutes * 60));
  return Math.round(blocks * pricePerBlock * 100) / 100;
}

module.exports = { priceFor };
