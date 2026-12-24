const Booking = require('../models/Booking');

const MIN_LEAD_MINUTES = 30;
const ACTIVE = ['pending', 'accepted'];

/** Start of the given calendar day in server-local time. */
const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };

/**
 * Generate bookable slots for a counsellor for `days` days starting at `from`.
 * A slot is unavailable when it is in the past (or too soon) or overlaps an active booking.
 */
async function generateSlots(counsellor, from = new Date(), days = 14) {
  const first = startOfDay(from);
  const last = new Date(first); last.setDate(last.getDate() + days);

  const booked = await Booking.find({
    counsellor: counsellor._id,
    status: { $in: ACTIVE },
    startsAt: { $gte: first, $lt: last },
  }).select('startsAt durationMinutes').lean();

  const step = counsellor.slotMinutes || 50;
  const workingDays = counsellor.workingDays?.length ? counsellor.workingDays : [1, 2, 3, 4, 5];
  const earliest = Date.now() + MIN_LEAD_MINUTES * 60000;
  const slots = [];

  for (let i = 0; i < days; i++) {
    const day = new Date(first); day.setDate(first.getDate() + i);
    if (!workingDays.includes(day.getDay())) continue;
    const open = new Date(day); open.setHours(counsellor.workStart ?? 10, 0, 0, 0);
    const close = new Date(day); close.setHours(counsellor.workEnd ?? 17, 0, 0, 0);
    for (let t = open.getTime(); t + step * 60000 <= close.getTime(); t += (step + 10) * 60000) {
      const start = new Date(t);
      const end = t + step * 60000;
      const clash = booked.some((b) => {
        const bs = new Date(b.startsAt).getTime();
        const be = bs + (b.durationMinutes || 50) * 60000;
        return t < be && end > bs;
      });
      slots.push({ startsAt: start.toISOString(), durationMinutes: step, available: !clash && t >= earliest });
    }
  }
  return slots;
}

module.exports = { generateSlots, MIN_LEAD_MINUTES, ACTIVE };
