// C · login and "who am I". The JWT carries { sub, role, email, name } and is checked by every service.
const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const { toUser, toLogin } = require('../views/user.view');
const { ApiError } = require('../middleware/errors');

async function login(req, res) {
  const email = String(req.body.email || '').toLowerCase().trim();
  const user = await User.findOne({ email }).select('+passwordHash');
  // Same answer for an unknown email and a wrong password: never say which one was wrong.
  if (!user || !(await user.checkPassword(req.body.password))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email ou mot de passe incorrect.');
  }
  if (!user.active) throw new ApiError(403, 'USER_DISABLED', 'Ce compte est désactivé.');
  user.lastLoginAt = new Date();
  await user.save();
  const token = jwt.sign({ role: user.role, email: user.email, name: user.name }, config.jwtSecret,
    { subject: String(user._id), expiresIn: config.jwtExpiresIn });
  res.json(toLogin(token, user, config.jwtExpiresIn));
}

async function me(req, res) {
  const user = await User.findById(req.user.id);
  if (!user || !user.active) throw new ApiError(401, 'USER_NOT_FOUND', 'Compte introuvable ou désactivé.');
  res.json(toUser(user));
}

module.exports = { login, me };
