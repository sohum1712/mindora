const mongoose = require('mongoose');

const followSchema = new mongoose.Schema({
  follower: { type: String, required: true, index: true },   // "role:id"
  following: { type: String, required: true, index: true },  // "role:id"
}, { timestamps: { createdAt: true, updatedAt: false } });

followSchema.index({ follower: 1, following: 1 }, { unique: true });

module.exports = mongoose.model('Follow', followSchema);
