// V · payments and the totals for the dashboard.
const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

const toPayment = (p) => ({
  id: String(p._id),
  type: p.type,
  uid: p.uid,
  clientId: p.clientId,
  amount: p.amount,
  balanceAfter: p.balanceAfter,
  source: p.source,
  reference: p.reference,
  createdAt: p.createdAt,
});

// rows = [{ _id: 'RECHARGE', count, total }, { _id: 'DEBIT', ... }] from an aggregation
function toSummary(rows) {
  const pick = (t) => rows.find((r) => r._id === t) || { count: 0, total: 0 };
  const recharges = { count: pick('RECHARGE').count, total: round2(pick('RECHARGE').total) };
  const debits = { count: pick('DEBIT').count, total: round2(pick('DEBIT').total) };
  return { recharges, debits, net: round2(recharges.total - debits.total) };
}

module.exports = { toPayment, toSummary };
