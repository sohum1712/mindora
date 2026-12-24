const mongoose = require('mongoose');
const { hashPassword, isHashed } = require('../utils/password');

const studentSchema = new mongoose.Schema({
  fullName: {
    type: String,
    required: true,
    trim: true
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
    required: true,
    minlength: 6
  },
  phone: {
    type: String,
    trim: true
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', 'prefer-not-to-say', ''],
    default: ''
  },
  dateOfBirth: {
    type: Date
  },
  university: {
    type: String,
    required: true
  },
  department: {
    type: String,
    required: true
  },
  yearOfStudy: {
    type: String,
    required: true,
    enum: ['1st-year', '2nd-year', '3rd-year', '4th-year', 'final-year', 'postgraduate', 'other']
  },
  preferredLanguage: {
    type: String,
    required: true
  },
  consent: {
    type: Boolean,
    required: true
  },
  bio: { type: String, default: '', trim: true, maxlength: 500 },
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
}, {
  timestamps: true
});

studentSchema.pre('save', async function () {
  if (this.isModified('password') && !isHashed(this.password)) {
    this.password = await hashPassword(this.password);
  }
});

module.exports = mongoose.model('Student', studentSchema);