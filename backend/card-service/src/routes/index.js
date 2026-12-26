// Routes · card-service
const express = require('express');
const { asyncHandler: h } = require('../middleware/errors');
const { requireRole, requireService, allowRolesOrService } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { STATUSES } = require('../models/Card');
const c = require('../controllers/card.controller');

const router = express.Router();

router.get('/api/cards', allowRolesOrService('ADMIN', 'AGENT'), h(c.listCards));
router.post('/api/cards', requireRole('ADMIN'), validate({
  uid: { required: true, type: 'string' }, clientId: { type: 'string' }, label: { type: 'string', maxLength: 60 },
  balance: { type: 'number', min: 0, max: 500 }, status: { type: 'string', enum: STATUSES },
}), h(c.createCard));
router.get('/api/cards/:uid', allowRolesOrService('ADMIN', 'AGENT'), h(c.getCard));
router.patch('/api/cards/:uid', requireRole('ADMIN'), validate({
  clientId: { type: 'string' }, label: { type: 'string', maxLength: 60 }, status: { type: 'string', enum: STATUSES },
}), h(c.updateCard));
router.post('/api/cards/:uid/recharge', requireRole('ADMIN'),
  validate({ amount: { required: true, type: 'number', min: 0.01, max: 500 } }), h(c.rechargeCard));
router.patch('/api/cards/:uid/debit', requireService,
  validate({ amount: { required: true, type: 'number', min: 0, max: 10000 } }), h(c.debitCard));

module.exports = router;
