// Routes · visit-service
const express = require('express');
const { asyncHandler: h } = require('../middleware/errors');
const { requireRole, requireDeviceKey } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const accessCtrl = require('../controllers/access.controller');
const visits = require('../controllers/visit.controller');

const router = express.Router();

router.post('/api/access', requireDeviceKey,
  validate({ uid: { required: true, type: 'string' }, deviceId: { type: 'string' } }), h(accessCtrl.access));
router.get('/api/visits', requireRole('ADMIN', 'AGENT'), h(visits.listVisits));
router.get('/api/visits/:id', requireRole('ADMIN', 'AGENT'), h(visits.getVisit));
router.get('/api/cards/:uid/visits', requireRole('ADMIN', 'AGENT'), h(visits.listCardVisits));

module.exports = router;
