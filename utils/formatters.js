export function formatCurrency(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN')}`;
}

export function formatDuration(minutes) {
  const mins = Number(minutes || 0);
  if (mins < 60) return `${mins} mins`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs} hr`;
}

export function formatDistance(km) {
  return `${Number(km || 0).toFixed(1)} km`;
}

export function formatDateChoices(daysCount = 4) {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return Array.from({ length: daysCount }, (_, offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return {
      iso: d.toISOString().split('T')[0],
      label: offset === 0 ? 'Today' : offset === 1 ? 'Tomorrow' : days[d.getDay()],
      dateText: `${d.getDate()} ${months[d.getMonth()]}`,
    };
  });
}

export function getBookingStatusLabel(status) {
  const labels = {
    PENDING: 'Pending Confirmation',
    PENDING_PAYMENT: 'Payment Pending',
    CONFIRMED: 'Booking Confirmed',
    PROFESSIONAL_ON_THE_WAY: 'Pro On the Way',
    IN_PROGRESS: 'Service In Progress',
    COMPLETED: 'Service Completed',
    CANCELLED: 'Cancelled',
    OPEN: 'Open',
    RESOLVED: 'Resolved',
    confirmed: 'Booking Confirmed',
    pro_assigned: 'Professional Assigned',
    on_the_way: 'Pro On the Way',
    arrived: 'Pro Arrived',
    in_progress: 'Service In Progress',
    completed: 'Service Completed',
    cancelled: 'Cancelled',
  };
  return labels[status] || 'Booking Confirmed';
}

export function getTicketStatusLabel(status) {
  const labels = {
    OPEN: 'Open',
    IN_PROGRESS: 'In Progress',
    RESOLVED: 'Resolved',
  };
  return labels[status] || 'Open';
}

export function formatReadableTimestamp(isoString) {
  if (!isoString) return 'Pending';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return String(isoString);
  return parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
