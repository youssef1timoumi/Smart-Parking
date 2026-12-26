// client-service has nothing to prepare at start-up besides its indexes.
const Client = require('./models/Client');

module.exports = async function startup() {
  await Client.init();
};
