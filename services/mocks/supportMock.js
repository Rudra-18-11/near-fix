const MOCK_DELAY_MS = 400;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const SUPPORT_FAQS = [
  {
    id: 'faq-reschedule',
    question: 'How do I reschedule or cancel a booking?',
    answer:
      'Open your booking from the Bookings tab and tap Cancel before the technician marks the job In Progress. You can then pick a new slot anytime with Rebook.',
  },
  {
    id: 'faq-warranty',
    question: 'What does the 30-day NearFix service warranty cover?',
    answer:
      'If the same issue recurs within 30 days of job completion, NearFix sends a verified specialist to re-inspect and resolve it with zero revisit fee.',
  },
  {
    id: 'faq-refund',
    question: 'When will I receive a refund for a cancelled prepaid booking?',
    answer:
      'Prepaid UPI, card, or net banking refunds are initiated automatically upon cancellation and reflect in 3–5 business days.',
  },
  {
    id: 'faq-pricing',
    question: 'Are spare parts included in the service quote?',
    answer:
      'Standard inspection and labour charges are included in the booking total. Any extra spare parts are approved by you upfront before replacement.',
  },
  {
    id: 'faq-safety',
    question: 'Are NearFix professionals background verified?',
    answer:
      'Yes. Every partner completes government ID checks, police verification, and skill assessments before taking bookings.',
  },
];

let mockTicketStore = [
  {
    id: 'TKT-1042',
    subject: 'Clarification on AC jet service invoice',
    message: 'Could you share the GST breakup for my last AC servicing invoice?',
    bookingId: null,
    status: 'RESOLVED',
    createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
    lastReply: 'GST invoice breakdown sent to your registered email address.',
  },
];

export const supportMock = {
  async getFaqs() {
    await wait(MOCK_DELAY_MS);
    return SUPPORT_FAQS;
  },

  async getTickets() {
    await wait(MOCK_DELAY_MS);
    return [...mockTicketStore];
  },

  async submitTicket({ subject, message, bookingId = null }) {
    await wait(MOCK_DELAY_MS + 100);
    const ticketId = `TKT-${Math.floor(1100 + Math.random() * 8899)}`;
    const newTicket = {
      id: ticketId,
      subject,
      message,
      bookingId: bookingId || null,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
      lastReply: 'Our support specialist will respond within 2 hours.',
    };
    mockTicketStore = [newTicket, ...mockTicketStore];
    return { ticketId, ticket: newTicket };
  },
};
