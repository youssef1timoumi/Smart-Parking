// First start: if there is no user yet, create the ADMIN account from ADMIN_EMAIL / ADMIN_PASSWORD
// (or a random password printed once in the logs).
const crypto = require('crypto');
const config = require('./config');
const User = require('./models/User');

module.exports = async function startup() {
  await User.init();   // build the unique email index before the first insert
  if (await User.estimatedDocumentCount()) return;
  const password = config.adminPassword || crypto.randomBytes(9).toString('base64url');
  const admin = new User({ name: 'Administrateur', email: config.adminEmail, role: 'ADMIN' });
  await admin.setPassword(password);
  await admin.save();
  console.log(`[auth] first start: created ADMIN ${config.adminEmail}${config.adminPassword ? '' : ` with password ${password}`}`);
};
