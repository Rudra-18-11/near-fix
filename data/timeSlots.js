const SLOTS_CONFIG = [
  { id: '09:00', startHour: 9, label: '09:00 AM', period: 'Morning' },
  { id: '10:00', startHour: 10, label: '10:00 AM', period: 'Morning' },
  { id: '11:00', startHour: 11, label: '11:00 AM', period: 'Morning' },
  { id: '12:00', startHour: 12, label: '12:00 PM', period: 'Afternoon' },
  { id: '13:00', startHour: 13, label: '01:00 PM', period: 'Afternoon' },
  { id: '14:00', startHour: 14, label: '02:00 PM', period: 'Afternoon' },
  { id: '15:00', startHour: 15, label: '03:00 PM', period: 'Afternoon' },
  { id: '16:00', startHour: 16, label: '04:00 PM', period: 'Evening' },
  { id: '17:00', startHour: 17, label: '05:00 PM', period: 'Evening' },
  { id: '18:00', startHour: 18, label: '06:00 PM', period: 'Evening' },
  { id: '19:00', startHour: 19, label: '07:00 PM', period: 'Evening' },
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function hashSeed(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) % 1000003;
  }
  return hash;
}

export function formatLocalIsoDate(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getNext14Days() {
  const base = new Date();
  base.setHours(0, 0, 0, 0);

  return Array.from({ length: 14 }, (_, index) => {
    const d = new Date(base);
    d.setDate(base.getDate() + index);
    return {
      iso: formatLocalIsoDate(d),
      dayName: index === 0 ? 'Today' : index === 1 ? 'Tomorrow' : WEEKDAYS[d.getDay()],
      dateNum: String(d.getDate()),
      monthLabel: MONTHS[d.getMonth()],
      displayLabel:
        index === 0
          ? `Today, ${d.getDate()} ${MONTHS[d.getMonth()]}`
          : index === 1
            ? `Tomorrow, ${d.getDate()} ${MONTHS[d.getMonth()]}`
            : `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`,
    };
  });
}

export function generateTimeSlotsForDate(dateIso, professionalId = 'any', now = new Date()) {
  const todayIso = formatLocalIsoDate(now);
  const currentHour = now.getHours();
  const isToday = dateIso === todayIso;

  return SLOTS_CONFIG.map((slot) => {
    const isPast = isToday && slot.startHour <= currentHour;
    // Deterministic mock busy-ness so re-checking a slot produces consistent availability
    const seed = hashSeed(`${professionalId || 'any'}-${dateIso}-${slot.id}`);
    const isBooked = seed % 5 === 0;

    return {
      id: slot.id,
      label: slot.label,
      period: slot.period,
      startHour: slot.startHour,
      available: !isPast && !isBooked,
      reason: isPast ? 'past' : isBooked ? 'booked' : null,
    };
  });
}

export { SLOTS_CONFIG };
