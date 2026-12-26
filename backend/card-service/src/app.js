// Express app: JSON body, CORS, the service's routes, /health, 404 and the common error format.
const express = require('express');
const cors = require('cors');
const config = require('./config');
const { mongoose } = require('./db');
const { notFound, errorHandler } = require('./middleware/errors');

function createApp(router) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use(cors());
  app.use(express.json({ limit: '100kb' }));
  app.get('/health', (req, res) => res.json({
    status: mongoose.connection.readyState === 1 ? 'ok' : 'degraded',
    service: config.serviceName,
    db: mongoose.connection.readyState === 1 ? 'up' : 'down',
    uptimeSec: Math.round(process.uptime()),
  }));
  app.use(router);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
