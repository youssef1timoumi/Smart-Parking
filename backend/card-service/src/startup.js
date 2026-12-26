// card-service: build the unique uid index before the first request.
const Card = require('./models/Card');

module.exports = async function startup() {
  await Card.init();
};
