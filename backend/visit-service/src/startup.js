// visit-service: build the indexes used on every tap.
const Visit = require('./models/Visit');

module.exports = async function startup() {
  await Visit.init();
};
