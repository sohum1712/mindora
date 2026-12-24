const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  owner: { type: String, required: true, index: true }, // "role:id"
  type: { type: String, required: true },
  title: { type: String, required: true },
  body: { type: String, default: '' },
  link: { type: String, default: '' },
  read: { type: Boolean, default: false },
}, { timestamps: { createdAt: true, updatedAt: false } });

notificationSchema.index({ owner: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
