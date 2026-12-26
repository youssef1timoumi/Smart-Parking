// C · user management (ADMIN only).
const User = require('../models/User');
const { toUser } = require('../views/user.view');
const { ApiError } = require('../middleware/errors');

async function findOr404(id) {
  const user = await User.findById(id);
  if (!user) throw new ApiError(404, 'USER_NOT_FOUND', 'Utilisateur introuvable.');
  return user;
}

async function listUsers(req, res) {
  const filter = {};
  if (req.query.role) filter.role = String(req.query.role).toUpperCase();
  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json(users.map(toUser));
}

async function getUser(req, res) {
  res.json(toUser(await findOr404(req.params.id)));
}

async function createUser(req, res) {
  const { name, email, password, role } = req.body;
  if (await User.exists({ email: String(email).toLowerCase().trim() })) {
    throw new ApiError(409, 'EMAIL_TAKEN', 'Cet email est déjà utilisé.');
  }
  const user = new User({ name, email, role });
  await user.setPassword(password);
  await user.save();
  res.status(201).json(toUser(user));
}

async function updateUser(req, res) {
  const user = await findOr404(req.params.id);
  const self = String(user._id) === req.user.id;
  const { name, role, active, password } = req.body;
  if (self && (active === false || (role && role !== user.role))) {
    throw new ApiError(409, 'CANNOT_CHANGE_SELF', 'Vous ne pouvez pas désactiver ou rétrograder votre propre compte.');
  }
  if (name !== undefined) user.name = name;
  if (role !== undefined) user.role = role;
  if (active !== undefined) user.active = active;
  if (password) await user.setPassword(password);
  await user.save();
  res.json(toUser(user));
}

async function deleteUser(req, res) {
  const user = await findOr404(req.params.id);
  if (String(user._id) === req.user.id) throw new ApiError(409, 'CANNOT_DELETE_SELF', 'Vous ne pouvez pas supprimer votre propre compte.');
  await user.deleteOne();
  res.status(204).end();
}

module.exports = { listUsers, getUser, createUser, updateUser, deleteUser };
