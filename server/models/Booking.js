const mongoose = require('mongoose');
const crypto = require('crypto');

const STATUSES = ['pending', 'accepted', 'declined', 'cancelled', 'completed'];

const bookingSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true, index: true },
  counsellor: { type: mongoose.Schema.Types.ObjectId, ref: 'Counsellor', required: true, index: true },
  studentName: { type: String, required: true },
  counsellorName: { type: String, required: true },
  startsAt: { type: Date, required: true, index: true },
  durationMinutes: { type: Number, default: 50, min: 15, max: 180 },
  sessionType: { type: String, enum: ['Video Call', 'Voice Call', 'Chat'], default: 'Video Call' },
  topics: { type: [String], default: [] },
  message: { type: String, default: '', maxlength: 1000 },
  status: { type: String, enum: STATUSES, default: 'pending', index: true },
  /** Set when the counsellor proposes a different time instead of accepting as-is. */
  proposedStartsAt: { type: Date },
  declineReason: { type: String, default: '', maxlength: 500 },
  /** Unguessable room name for the video call. */
  roomId: { type: String, default: () => crypto.randomBytes(12).toString('hex') },
  counsellorNotes: { type: String, default: '', maxlength: 4000 },
  rating: { type: Number, min: 1, max: 5 },
  review: { type: String, default: '', maxlength: 1000 },
  reviewedAt: { type: Date },
}, { timestamps: true });

bookingSchema.index({ counsellor: 1, startsAt: 1 });
bookingSchema.index({ student: 1, startsAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
module.exports.STATUSES = STATUSES;
