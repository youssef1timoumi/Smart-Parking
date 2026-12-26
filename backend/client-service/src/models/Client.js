// M · Client: the person who holds one or more RFID cards (the cards themselves live in card-service).
const { mongoose } = require('../db');

const clientSchema = new mongoose.Schema({
  firstName: { type: String, required: [true, 'firstName est obligatoire.'], trim: true, maxlength: 60 },
  lastName: { type: String, required: [true, 'lastName est obligatoire.'], trim: true, maxlength: 60 },
  email: {
    type: String, lowercase: true, trim: true, default: undefined,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'email invalide.'],
  },
  phone: { type: String, trim: true, match: [/^[+0-9 ()-]{6,20}$/, 'phone invalide.'] },
  notes: { type: String, trim: true, maxlength: 500 },
  active: { type: Boolean, default: true },
}, { timestamps: true, toJSON: { virtuals: true } });

clientSchema.index({ email: 1 }, { unique: true, sparse: true });
clientSchema.index({ lastName: 1, firstName: 1 });
clientSchema.virtual('fullName').get(function fullName() { return `${this.firstName} ${this.lastName}`; });

module.exports = mongoose.model('Client', clientSchema);
