// payment-service: indexes, then start consuming payment.queue.
const Payment = require('./models/Payment');
const startConsumer = require('./consumers/payment.consumer');

module.exports = async function startup() {
  await Payment.init();
  await startConsumer();
};
