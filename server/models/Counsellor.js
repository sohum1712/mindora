const mongoose = require('mongoose');
const { hashPassword, isHashed } = require('../utils/password');

const counsellorSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true
  },
  profilePicture: {
    type: String,
    default: null
  },
  specialization: {
    type: String,
    default: 'Clinical Psychologist & Mental Health Specialist'
  },
  qualifications: {
    type: String,
    default: 'M.A. Psychology, Ph.D. Clinical Psychology'
  },
  experience: {
    type: String,
    default: '8+ years experience'
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  phone: {
    type: String,
    default: ''
  },
  department: {
    type: String,
    default: ''
  },
  languages: {
    type: [String],
    default: []
  },
  gender: { type: String, default: '' },
  dateOfBirth: { type: Date },
  professionalTitle: { type: String, default: '' },
  yearsOfExperience: { type: String, default: '' },
  affiliation: { type: String, default: '' },
  availability: { type: String, default: '' },
  consent: { type: Boolean, default: false },
  bio: {
    type: String,
    default: ''
  },
  totalSessions: {
    type: Number,
    default: 0
  },
  weekSessions: {
    type: Number,
    default: 0
  },
  averageRating: {
    type: Number,
    default: 0
  },
  averageDuration: {
    type: Number,
    default: 0
  },
  activeDays: {
    type: Number,
    default: 0
  },
  location: { type: String, default: '', trim: true, maxlength: 120 },
  website: { type: String, default: '', trim: true, maxlength: 200 },
  preferences: {
    notifications: {
      enabled: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
      sound: { type: Boolean, default: true },
    },
    appearance: {
      fontSize: { type: Number, default: 16, min: 12, max: 22 },
      language: { type: String, default: 'en-US' },
      reduceMotion: { type: Boolean, default: false },
    },
    privacy: {
      dataCollection: { type: Boolean, default: false },
      analytics: { type: Boolean, default: true },
      activityStatus: { type: Boolean, default: true },
      showInCommunity: { type: Boolean, default: true },
    },
  },
  lastActive: { type: Date, default: Date.now },
  // Weekly availability used to generate bookable slots
  workingDays: { type: [Number], default: [1, 2, 3, 4, 5] }, // 0 = Sunday
  workStart: { type: Number, default: 10, min: 0, max: 23 },
  workEnd: { type: Number, default: 17, min: 1, max: 24 },
  slotMinutes: { type: Number, default: 50, min: 15, max: 120 },
}, {
  timestamps: true
});

counsellorSchema.pre('save', async function () {
  if (this.isModified('password') && !isHashed(this.password)) {
    this.password = await hashPassword(this.password);
  }
});

module.exports = mongoose.model('Counsellor', counsellorSchema);