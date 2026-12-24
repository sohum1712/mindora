const mongoose = require('mongoose');

const authorSchema = new mongoose.Schema({
  id: { type: mongoose.Schema.Types.ObjectId, required: true },
  role: { type: String, enum: ['student', 'counsellor'], required: true },
  name: { type: String, required: true },
}, { _id: false });

const commentSchema = new mongoose.Schema({
  author: { type: authorSchema, required: true },
  content: { type: String, required: true, trim: true, maxlength: 500 },
}, { timestamps: { createdAt: true, updatedAt: false } });

const postSchema = new mongoose.Schema({
  author: { type: authorSchema, required: true },
  content: { type: String, required: true, trim: true, maxlength: 1000 },
  tags: { type: [String], default: [], index: true },
  /** "role:id" keys of users who liked the post */
  likes: { type: [String], default: [] },
  comments: { type: [commentSchema], default: [] },
}, { timestamps: true });

postSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
