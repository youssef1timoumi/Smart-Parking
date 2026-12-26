// Routes · device-service
const express = require('express');
const { asyncHandler: h } = require('../middleware/errors');
const { requireRole, requireDeviceKey } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { TYPES } = require('../models/Device');
const c = require('../controllers/device.controller');

const router = express.Router();

router.post('/api/devices/:id/heartbeat', requireDeviceKey, h(c.heartbeat));
router.get('/api/devices', requireRole('ADMIN', 'AGENT'), h(c.listDevices));
router.get('/api/devices/:id', requireRole('ADMIN', 'AGENT'), h(c.getDevice));
router.patch('/api/devices/:id', requireRole('ADMIN'),
  validate({ name: { type: 'string', maxLength: 80 }, type: { type: 'string', enum: TYPES } }), h(c.updateDevice));
router.delete('/api/devices/:id', requireRole('ADMIN'), h(c.deleteDevice));

module.exports = router;
