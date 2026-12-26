// Routes · client-service
const express = require('express');
const { asyncHandler: h } = require('../middleware/errors');
const { requireRole, allowRolesOrService } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const c = require('../controllers/client.controller');

const router = express.Router();
const rules = {
  firstName: { required: true, type: 'string', maxLength: 60 },
  lastName: { required: true, type: 'string', maxLength: 60 },
  email: { type: 'string', maxLength: 120 },
  phone: { type: 'string', maxLength: 20 },
  notes: { type: 'string', maxLength: 500 },
  active: { type: 'boolean' },
};

router.get('/api/clients', requireRole('ADMIN', 'AGENT'), h(c.listClients));
router.post('/api/clients', requireRole('ADMIN'), validate(rules), h(c.createClient));
router.get('/api/clients/:id', allowRolesOrService('ADMIN', 'AGENT'), h(c.getClient));
router.put('/api/clients/:id', requireRole('ADMIN'), validate(rules, { partial: true }), h(c.updateClient));
router.delete('/api/clients/:id', requireRole('ADMIN'), h(c.deleteClient));

module.exports = router;
