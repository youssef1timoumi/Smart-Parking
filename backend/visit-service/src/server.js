// Entry point: MongoDB, RabbitMQ, service start-up tasks, then HTTP.
const config = require('./config');
const { connectDb } = require('./db');
const { connectEvents } = require('./events');
const { createApp } = require('./app');
const routes = require('./routes');
const startup = require('./startup');

(async () => {
  if (process.env.NODE_ENV === 'production' && [config.jwtSecret, config.serviceKey, config.deviceKey].some((v) => v.startsWith('dev-only'))) {
    console.error('[config] set JWT_SECRET, SERVICE_KEY and DEVICE_KEY before running in production');
    process.exit(1);
  }
  await connectDb();
  connectEvents();
  await startup();
  createApp(routes).listen(config.port, () => console.log(`[${config.serviceName}] listening on port ${config.port}`));
})().catch((e) => { console.error(e); process.exit(1); });
