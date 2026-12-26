// M · User: a dashboard account (ADMIN or AGENT). The password is only stored as a bcrypt hash.
const bcrypt = require('bcryptjs');
const { mongoose } = require('../db');

const ROLES = ['ADMIN', 'AGENT'];

const userSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'name est obligatoire.'], trim: true, minlength: 2, maxlength: 80 },
  email: {
    type: String, required: [true, 'email est obligatoire.'], unique: true, lowercase: true, trim: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'email invalide.'],
  },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ROLES, default: 'AGENT' },
  active: { type: Boolean, default: true },
  lastLoginAt: { type: Date, default: null },
}, { timestamps: true });

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(String(password), 10);
};
userSchema.methods.checkPassword = function checkPassword(password) {
  return bcrypt.compare(String(password || ''), this.passwordHash || '');
};

module.exports = mongoose.model('User', userSchema);
module.exports.ROLES = ROLES;
