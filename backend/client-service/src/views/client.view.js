// V · what a Client looks like in an API response.
const toClient = (c) => ({
  id: String(c._id),
  firstName: c.firstName,
  lastName: c.lastName,
  fullName: `${c.firstName} ${c.lastName}`,
  email: c.email || null,
  phone: c.phone || null,
  notes: c.notes || null,
  active: c.active,
  createdAt: c.createdAt,
  updatedAt: c.updatedAt,
});

// cards = null when card-service did not answer: the client is still shown.
const toClientWithCards = (c, cards) => ({ ...toClient(c), cards, cardsUnavailable: cards === null });

const toClientList = (clients, total, page, limit) => ({ items: clients.map(toClient), total, page, limit });

module.exports = { toClient, toClientWithCards, toClientList };
