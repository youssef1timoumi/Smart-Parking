// Settings from environment variables (see .env.example). One database per service.
require('dotenv').config();

module.exports = {
  serviceName: 'visit-service',
  port: Number(process.env.PORT) || 3004,
  mongoUrl: process.env.MONGO_URL || 'mongodb://localhost:27017/visit_db',
  rabbitUrl: process.env.RABBITMQ_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-jwt-secret',
  serviceKey: process.env.SERVICE_KEY || 'dev-only-service-key',
  deviceKey: process.env.DEVICE_KEY || 'dev-only-device-key',
  cardServiceUrl: process.env.CARD_SERVICE_URL || 'http://localhost:3003',
  pricePerBlock: Number(process.env.PRICE_PER_BLOCK) || 1,
  blockMinutes: Number(process.env.BLOCK_MINUTES) || 30,
};
