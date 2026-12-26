// V · what a User looks like in an API response (never the password hash).
const toUser = (u) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  role: u.role,
  active: u.active,
  lastLoginAt: u.lastLoginAt,
  createdAt: u.createdAt,
});

const toLogin = (token, user, expiresIn) => ({ token, tokenType: 'Bearer', expiresIn, user: toUser(user) });

module.exports = { toUser, toLogin };
