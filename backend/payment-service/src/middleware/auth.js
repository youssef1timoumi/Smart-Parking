// Who may call a route:
//  requireAuth          a valid JWT (issued by auth-service, same JWT_SECRET everywhere)
//  requireRole(...)     a JWT with one of these roles (ADMIN, AGENT)
//  requireDeviceKey     the ESP32 gate: header x-device-key
//  requireService       another microservice: header x-service-key
//  allowRolesOrService  a JWT with one of these roles OR another microservice
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config');
const { ApiError } = require('./errors');

const safeEqual = (a, b) => {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length > 0 && x.length === y.length && crypto.timingSafeEqual(x, y);
};

function readUser(req) {
  const header = req.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    const p = jwt.verify(header.slice(7).trim(), config.jwtSecret);
    return { id: p.sub, role: p.role, email: p.email, name: p.name };
  } catch {
    throw new ApiError(401, 'INVALID_TOKEN', 'Jeton invalide ou expiré.');
  }
}

function requireAuth(req, res, next) {
  try {
    const user = readUser(req);
    if (!user) return next(new ApiError(401, 'AUTH_REQUIRED', 'Authentification requise.'));
    req.user = user;
    next();
  } catch (e) { next(e); }
}

const requireRole = (...roles) => [requireAuth, (req, res, next) => (roles.includes(req.user.role)
  ? next() : next(new ApiError(403, 'FORBIDDEN', `Rôle requis : ${roles.join(' ou ')}.`)))];

const isService = (req) => safeEqual(req.get('x-service-key'), config.serviceKey);

function requireDeviceKey(req, res, next) {
  if (safeEqual(req.get('x-device-key'), config.deviceKey)) return next();
  next(new ApiError(401, 'INVALID_DEVICE_KEY', 'Clé d\'appareil invalide.'));
}

function requireService(req, res, next) {
  if (isService(req)) { req.service = true; return next(); }
  next(new ApiError(401, 'INVALID_SERVICE_KEY', 'Réservé aux appels entre services.'));
}

const allowRolesOrService = (...roles) => (req, res, next) => {
  if (isService(req)) { req.service = true; return next(); }
  const [auth, role] = requireRole(...roles);
  auth(req, res, (err) => (err ? next(err) : role(req, res, next)));
};

module.exports = { requireAuth, requireRole, requireDeviceKey, requireService, allowRolesOrService };
