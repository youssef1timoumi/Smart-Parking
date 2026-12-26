// Routes · payment-service (read-only: payments are written from RabbitMQ events)
const express = require('express');
const { asyncHandler: h } = require('../middleware/errors');
const { requireRole } = require('../middleware/auth');
const c = require('../controllers/payment.controller');

const router = express.Router();
const staff = requireRole('ADMIN', 'AGENT');

router.get('/api/payments', staff, h(c.listPayments));
router.get('/api/payments/summary', staff, h(c.summary));
router.get('/api/payments/:id', staff, h(c.getPayment));
router.get('/api/cards/:uid/payments', staff, h(c.listCardPayments));

module.exports = router;
