// Checks the request body before the controller runs.
// rules = { field: { required, type: 'string'|'number'|'boolean', min, max, enum, maxLength, pattern } }
const { ApiError } = require('./errors');

const validate = (rules, { partial = false } = {}) => (req, res, next) => {
  const body = req.body || {};
  const problems = [];
  for (const [field, r] of Object.entries(rules)) {
    const v = body[field];
    if (v === undefined || v === null || v === '') {
      if (r.required && !partial) problems.push(`${field} est obligatoire.`);
      continue;
    }
    if (r.type === 'number' && (typeof v !== 'number' || !Number.isFinite(v))) { problems.push(`${field} doit être un nombre.`); continue; }
    if (r.type === 'string' && typeof v !== 'string') { problems.push(`${field} doit être un texte.`); continue; }
    if (r.type === 'boolean' && typeof v !== 'boolean') { problems.push(`${field} doit être true ou false.`); continue; }
    if (r.min !== undefined && v < r.min) problems.push(`${field} doit être ≥ ${r.min}.`);
    if (r.max !== undefined && v > r.max) problems.push(`${field} doit être ≤ ${r.max}.`);
    if (r.maxLength !== undefined && String(v).length > r.maxLength) problems.push(`${field} : ${r.maxLength} caractères max.`);
    if (r.enum && !r.enum.includes(v)) problems.push(`${field} doit être : ${r.enum.join(', ')}.`);
    if (r.pattern && !r.pattern.test(String(v))) problems.push(`${field} a un format invalide.`);
  }
  if (problems.length) return next(new ApiError(400, 'VALIDATION_ERROR', problems.join(' ')));
  next();
};

module.exports = { validate };
