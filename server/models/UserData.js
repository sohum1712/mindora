const mongoose = require('mongoose');

/** Small per-user JSON documents (journal entries, habits, mood history…). */
const userDataSchema = new mongoose.Schema({
  owner: { type: String, required: true },  // "role:id"
  key: { type: String, required: true },
  value: { type: mongoose.Schema.Types.Mixed, default: null },
}, { timestamps: true });

userDataSchema.index({ owner: 1, key: 1 }, { unique: true });

module.exports = mongoose.model('UserData', userDataSchema);
