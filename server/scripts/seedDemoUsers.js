/**
 * Creates (or resets) the two demo accounts used in the README.
 *   npm run seed:demo
 * Safe to re-run: existing demo accounts are left as they are.
 */
'use strict';
const dns = require('dns');
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['8.8.8.8', '1.1.1.1']);
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const Student = require('../models/Student');
const Counsellor = require('../models/Counsellor');

const PASSWORD = 'Demo@1234';

(async () => {
  if (!process.env.MONGODB_URI) { console.error('MONGODB_URI is not set in server/.env'); process.exit(1); }
  await mongoose.connect(process.env.MONGODB_URI);

  if (!(await Student.findOne({ email: 'student.demo@mindora.app' }))) {
    await Student.create({
      fullName: 'Aarav Student', email: 'student.demo@mindora.app', password: PASSWORD,
      university: 'Mindora University', department: 'Computer Science', yearOfStudy: '2nd-year',
      preferredLanguage: 'English', consent: true,
    });
    console.log('Created student.demo@mindora.app');
  } else console.log('student.demo@mindora.app already exists');

  if (!(await Counsellor.findOne({ email: 'counsellor.demo@mindora.app' }))) {
    await Counsellor.create({
      fullName: 'Dr. Meera Shah', email: 'counsellor.demo@mindora.app', password: PASSWORD,
      professionalTitle: 'psychologist', qualifications: 'M.A. Psychology, Ph.D. Clinical Psychology',
      yearsOfExperience: '8', experience: '8+ years experience',
      specialization: 'Anxiety, Exam stress, Sleep, Burnout', languages: ['English', 'Hindi'],
      affiliation: 'Mindora Wellness Centre', availability: 'Mon–Sat 9am–6pm', consent: true,
      workingDays: [1, 2, 3, 4, 5, 6], workStart: 9, workEnd: 18, slotMinutes: 50,
    });
    console.log('Created counsellor.demo@mindora.app');
  } else console.log('counsellor.demo@mindora.app already exists');

  console.log(`\nDemo password for both: ${PASSWORD}`);
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
