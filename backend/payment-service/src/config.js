// Settings from environment variables (see .env.example). One database per service.
require('dotenv').config();

module.exports = {
  serviceName: 'payment-service',
  port: Number(process.env.PORT) || 3005,
  mongoUrl: process.env.MONGO_URL || 'mongodb://localhost:27017/payment_db',
  rabbitUrl: process.env.RABBITMQ_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-jwt-secret',
  serviceKey: process.env.SERVICE_KEY || 'dev-only-service-key',
  deviceKey: process.env.DEVICE_KEY || 'dev-only-device-key',

};
