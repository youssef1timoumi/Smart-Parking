// API Gateway: the single entry point for the dashboard, the mobile app and the ESP32 gate.
//  - forwards each /api/... URL unchanged to the service that owns it (express-http-proxy)
//  - checks a JWT when one is sent (invalid/expired -> 401 before reaching any service)
//  - CORS for the allowed origins
//  - a stopped service -> 503 for its routes only; GET /health shows every service
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const proxy = require('express-http-proxy');
const jwt = require('jsonwebtoken');

const PORT = Number(process.env.PORT) || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-jwt-secret';
const SERVICES = {
  auth: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
  client: process.env.CLIENT_SERVICE_URL || 'http://localhost:3002',
  card: process.env.CARD_SERVICE_URL || 'http://localhost:3003',
  visit: process.env.VISIT_SERVICE_URL || 'http://localhost:3004',
  payment: process.env.PAYMENT_SERVICE_URL || 'http://localhost:3005',
  device: process.env.DEVICE_SERVICE_URL || 'http://localhost:3006',
};
const CORS_ORIGINS = (process.env.CORS_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);

if (process.env.NODE_ENV === 'production' && JWT_SECRET.startsWith('dev-only')) {
  console.error('[gateway] set JWT_SECRET before running in production');
  process.exit(1);
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(cors(CORS_ORIGINS.length ? { origin: CORS_ORIGINS } : undefined));

// A token, when present, must be valid. Routes without a token (login, ESP32 with its device key)
// pass through; each service still enforces its own roles.
app.use('/api', (req, res, next) => {
  const header = req.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return next();
  try {
    jwt.verify(header.slice(7).trim(), JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'INVALID_TOKEN', message: 'Jeton invalide ou expiré.' });
  }
});

const forward = (name) => proxy(SERVICES[name], {
  proxyReqPathResolver: (req) => req.originalUrl,              // keep the full /api/... path
  timeout: 5000,
  proxyErrorHandler: (err, res) => res.status(503).json({ error: 'SERVICE_UNAVAILABLE', message: `${name}-service ne répond pas.` }),
});

// Order matters: the more specific /api/cards/:uid/... routes before /api/cards.
app.use(/^\/api\/cards\/[^/]+\/visits/, forward('visit'));
app.use(/^\/api\/cards\/[^/]+\/payments/, forward('payment'));
app.use('/api/auth', forward('auth'));
app.use('/api/users', forward('auth'));
app.use('/api/clients', forward('client'));
app.use('/api/cards', forward('card'));
app.use('/api/access', forward('visit'));
app.use('/api/visits', forward('visit'));
app.use('/api/payments', forward('payment'));
app.use('/api/devices', forward('device'));

// Gateway + every service, for the dashboard and for "docker compose ps".
app.get('/health', async (req, res) => {
  const entries = await Promise.all(Object.entries(SERVICES).map(async ([name, url]) => {
    try {
      const r = await fetch(`${url}/health`, { signal: AbortSignal.timeout(1500) });
      const body = await r.json();
      return [`${name}-service`, body.status || 'ok'];
    } catch {
      return [`${name}-service`, 'down'];
    }
  }));
  const services = Object.fromEntries(entries);
  const allOk = Object.values(services).every((s) => s === 'ok');
  res.status(allOk ? 200 : 503).json({ status: allOk ? 'ok' : 'degraded', gateway: 'ok', services });
});

app.use((req, res) => res.status(404).json({ error: 'NOT_FOUND', message: `Route ${req.method} ${req.originalUrl} introuvable.` }));

app.listen(PORT, () => console.log(`[api-gateway] listening on port ${PORT}`));
