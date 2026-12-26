// HTTP calls to another microservice (never its database): adds x-service-key and a timeout.
// Returns { status, data }; throws ApiError 503 when the other service does not answer.
const config = require('../config');
const { ApiError } = require('../middleware/errors');

async function callService(baseUrl, path, { method = 'GET', body, timeoutMs = 2000, name = 'service' } = {}) {
  let res;
  try {
    res = await fetch(baseUrl + path, {
      method,
      headers: { 'Content-Type': 'application/json', 'x-service-key': config.serviceKey },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    throw new ApiError(503, `${name.toUpperCase().replace(/-/g, '_')}_UNAVAILABLE`, `${name} ne répond pas.`);
  }
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

module.exports = { callService };
