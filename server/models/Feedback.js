const mongoose = require('mongoose');

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Round to 2 decimal places.
 */
const r2 = (v) => Math.round(v * 100) / 100;

/**
 * Compute the four composite scores from a raw ratings object.
 *
 * Scoring key (from the MSA research guide):
 *   Usability                = mean(Q2, Q9)
 *   Empathy & Social Presence = mean(Q3, Q4)   ← mediator
 *   Stigma Reduction          = mean(Q5, Q6)   ← primary outcome
 *   Help-Seeking Intention    = mean(Q7, Q8)   ← primary outcome
 *
 * All composites are on the 1–5 Likert scale.
 */
function computeScores(r) {
  return {
    usability:               r2((r.q2 + r.q9) / 2),
    empathy_social_presence: r2((r.q3 + r.q4) / 2),
    stigma_reduction:        r2((r.q5 + r.q6) / 2),
    help_seeking_intention:  r2((r.q7 + r.q8) / 2),
  };
}

// ─── Sub-schemas ──────────────────────────────────────────────────────────────

const ratingsSchema = new mongoose.Schema({
  q2: { type: Number, required: true, min: 1, max: 5 },
  q3: { type: Number, required: true, min: 1, max: 5 },
  q4: { type: Number, required: true, min: 1, max: 5 },
  q5: { type: Number, required: true, min: 1, max: 5 },
  q6: { type: Number, required: true, min: 1, max: 5 },
  q7: { type: Number, required: true, min: 1, max: 5 },
  q8: { type: Number, required: true, min: 1, max: 5 },
  q9: { type: Number, required: true, min: 1, max: 5 },
}, { _id: false });

/**
 * scores — pre-computed composite means stored alongside raw ratings.
 * Written once on insert (pre-save hook) and never changed unless ratings change.
 * Having them on the document avoids re-computing them on every analytics query.
 */
const scoresSchema = new mongoose.Schema({
  usability:               { type: Number, min: 1, max: 5 },
  empathy_social_presence: { type: Number, min: 1, max: 5 },
  stigma_reduction:        { type: Number, min: 1, max: 5 },
  help_seeking_intention:  { type: Number, min: 1, max: 5 },
}, { _id: false });

// ─── Main schema ──────────────────────────────────────────────────────────────

const feedbackSchema = new mongoose.Schema({
  modality: {
    type: String,
    required: [true, 'Modality is required'],
    enum: {
      values: ['Text-only', 'Voice-only', 'Voice with Avatar'],
      message: '{VALUE} is not a valid modality',
    },
    index: true,
  },
  ratings: {
    type: ratingsSchema,
    required: [true, 'Ratings are required'],
  },
  /**
   * Pre-computed composite scores — auto-populated by the pre-save hook.
   * Stored in DB so analytics queries can $group/$avg directly on these fields
   * without re-reading all raw questions.
   */
  scores: {
    type: scoresSchema,
    default: {},
  },
  comments: {
    type: String,
    default: '',
    maxlength: [2000, 'Comments cannot exceed 2000 characters'],
    trim: true,
  },
}, {
  timestamps: true,        // adds createdAt + updatedAt
  collection: 'feedback',
});

// ─── Indexes ──────────────────────────────────────────────────────────────────

feedbackSchema.index({ createdAt: -1 });
feedbackSchema.index({ modality: 1, createdAt: -1 });

// ─── Pre-save hook ────────────────────────────────────────────────────────────

/**
 * Always (re)compute composite scores from raw ratings before writing.
 * This keeps `scores.*` in sync even if ratings are updated later.
 */
feedbackSchema.pre('save', function () {
  if (this.ratings) {
    this.scores = computeScores(this.ratings);
  }
});

// ─── Static helpers (available on the model) ──────────────────────────────────

feedbackSchema.statics.computeScores = computeScores;

module.exports = mongoose.model('Feedback', feedbackSchema);
