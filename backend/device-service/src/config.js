// Settings from environment variables (see .env.example). One database per service.
require('dotenv').config();

module.exports = {
  serviceName: 'device-service',
  port: Number(process.env.PORT) || 3006,
  mongoUrl: process.env.MONGO_URL || 'mongodb://localhost:27017/device_db',
  rabbitUrl: process.env.RABBITMQ_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-jwt-secret',
  serviceKey: process.env.SERVICE_KEY || 'dev-only-service-key',
  deviceKey: process.env.DEVICE_KEY || 'dev-only-device-key',
  offlineAfterSec: Number(process.env.OFFLINE_AFTER_SEC) || 15,
};
