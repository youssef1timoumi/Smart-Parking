// Routes · auth-service
const express = require('express');
const rateLimit = require('express-rate-limit');
const { asyncHandler: h } = require('../middleware/errors');
const { requireAuth, requireRole } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const { ROLES } = require('../models/User');
const auth = require('../controllers/auth.controller');
const users = require('../controllers/user.controller');

const router = express.Router();

// 10 login attempts per minute per IP, then 429.
const loginLimiter = rateLimit({
  windowMs: 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ error: 'TOO_MANY_ATTEMPTS', message: 'Trop d\'essais, réessayez dans une minute.' }),
});

router.post('/api/auth/login', loginLimiter,
  validate({ email: { required: true, type: 'string' }, password: { required: true, type: 'string' } }), h(auth.login));
router.get('/api/auth/me', requireAuth, h(auth.me));

const userRules = {
  name: { required: true, type: 'string', maxLength: 80 },
  email: { required: true, type: 'string', maxLength: 120 },
  password: { required: true, type: 'string', maxLength: 128 },
  role: { type: 'string', enum: ROLES },
  active: { type: 'boolean' },
};
router.get('/api/users', requireRole('ADMIN'), h(users.listUsers));
router.post('/api/users', requireRole('ADMIN'), validate(userRules), (req, res, next) => (String(req.body.password).length < 8
  ? res.status(400).json({ error: 'VALIDATION_ERROR', message: 'password : 8 caractères minimum.' }) : next()), h(users.createUser));
router.get('/api/users/:id', requireRole('ADMIN'), h(users.getUser));
router.put('/api/users/:id', requireRole('ADMIN'), validate(userRules, { partial: true }), h(users.updateUser));
router.delete('/api/users/:id', requireRole('ADMIN'), h(users.deleteUser));

module.exports = router;
