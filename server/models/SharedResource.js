const mongoose = require('mongoose');

const sharedResourceSchema = new mongoose.Schema({
  tab: { type: String, enum: ['articles', 'guides', 'videos', 'tools', 'faq', 'audios'], required: true, index: true },
  resource: { type: mongoose.Schema.Types.Mixed, required: true },
  author: {
    id: { type: mongoose.Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
  },
}, { timestamps: true });

module.exports = mongoose.model('SharedResource', sharedResourceSchema);
