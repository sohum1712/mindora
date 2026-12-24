const Student = require('../models/Student');
const Counsellor = require('../models/Counsellor');
const Notification = require('../models/Notification');

const MODELS = { student: Student, counsellor: Counsellor };

const modelFor = (role) => MODELS[role];
const keyOf = (role, id) => `${role}:${id}`;
const parseKey = (key) => {
  const [role, id] = String(key).split(':');
  return MODELS[role] && /^[a-f\d]{24}$/i.test(id || '') ? { role, id } : null;
};

/** Loads the full user document for the authenticated request. */
const loadAuthUser = (auth) => MODELS[auth.role].findById(auth.id);

/** Safe public subset of a profile. */
function publicProfile(doc, role) {
  const o = doc.toObject ? doc.toObject() : doc;
  const base = {
    id: String(o._id),
    role,
    name: o.fullName,
    bio: o.bio || '',
    location: o.location || '',
    createdAt: o.createdAt,
  };
  if (role === 'counsellor') {
    Object.assign(base, {
      title: o.professionalTitle || '',
      specialization: o.specialization || '',
      qualifications: o.qualifications || '',
      experience: o.experience || '',
      languages: o.languages || [],
      affiliation: o.affiliation || '',
      isAvailable: o.isAvailable !== false,
    });
  } else {
    Object.assign(base, { university: o.university || '', department: o.department || '' });
  }
  return base;
}

/** Full private profile for "me" (never includes the password hash). */
function privateProfile(doc, role) {
  const o = doc.toObject ? doc.toObject() : { ...doc };
  delete o.password;
  delete o.__v;
  return { ...o, role, userType: role };
}

/** Fire-and-forget notification. */
function notify(role, id, { type, title, body = '', link = '' }) {
  return Notification.create({ owner: keyOf(role, id), type, title, body, link })
    .catch((e) => console.error('[notify]', e.message));
}

module.exports = { modelFor, keyOf, parseKey, loadAuthUser, publicProfile, privateProfile, notify };
