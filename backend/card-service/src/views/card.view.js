// V · what a Card looks like in an API response.
const toCard = (c) => ({
  uid: c.uid,
  clientId: c.clientId || null,
  assigned: !!c.clientId,
  label: c.label || null,
  balance: c.balance,
  status: c.status,
  lastSeenAt: c.lastSeenAt,
  createdAt: c.createdAt,
  updatedAt: c.updatedAt,
});

// Result of a debit: what was asked, what could really be taken, what is missing.
const toDebit = (card, charged, requested) => ({
  uid: card.uid,
  clientId: card.clientId || null,
  balance: card.balance,
  requested,
  charged,
  shortfall: Math.round((requested - charged) * 100) / 100,
});

module.exports = { toCard, toDebit };
