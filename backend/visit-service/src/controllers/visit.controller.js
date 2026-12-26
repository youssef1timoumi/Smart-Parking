// C · the visit journal (dashboard and app).
const Visit = require('../models/Visit');
const { toVisit } = require('../views/visit.view');
const { ApiError } = require('../middleware/errors');

function filterFrom(query) {
  const filter = {};
  if (query.status) filter.status = String(query.status).toUpperCase();
  if (query.uid) filter.uid = String(query.uid).toUpperCase();
  if (query.from || query.to) {
    filter.entryAt = {};
    if (query.from) filter.entryAt.$gte = new Date(query.from);
    if (query.to) filter.entryAt.$lte = new Date(query.to);
  }
  return filter;
}
const limitOf = (q) => Math.min(500, Math.max(1, Number(q.limit) || 50));

async function listVisits(req, res) {
  const visits = await Visit.find(filterFrom(req.query)).sort({ entryAt: -1 }).limit(limitOf(req.query));
  res.json(visits.map(toVisit));
}

async function getVisit(req, res) {
  const visit = await Visit.findById(req.params.id);
  if (!visit) throw new ApiError(404, 'VISIT_NOT_FOUND', 'Visite introuvable.');
  res.json(toVisit(visit));
}

async function listCardVisits(req, res) {
  const filter = { ...filterFrom(req.query), uid: String(req.params.uid).toUpperCase() };
  const visits = await Visit.find(filter).sort({ entryAt: -1 }).limit(limitOf(req.query));
  res.json(visits.map(toVisit));
}

module.exports = { listVisits, getVisit, listCardVisits };
