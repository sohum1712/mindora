const mongoose = require('mongoose');

const participantSchema = new mongoose.Schema({
  id: { type: mongoose.Schema.Types.ObjectId, required: true },
  role: { type: String, enum: ['student', 'counsellor'], required: true },
  name: { type: String, required: true },
  lastReadAt: { type: Date, default: () => new Date(0) },
}, { _id: false });

const conversationSchema = new mongoose.Schema({
  /** Sorted "role:id" pair — makes a 1-to-1 conversation unique. */
  pairKey: { type: String, required: true, unique: true },
  participants: { type: [participantSchema], validate: (v) => v.length === 2 },
  keys: { type: [String], index: true },
  lastMessage: { type: String, default: '' },
  lastMessageAt: { type: Date, default: Date.now, index: true },
}, { timestamps: true });

module.exports = mongoose.model('Conversation', conversationSchema);
