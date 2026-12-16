import { USE_MOCKS } from '../constants/config';
import { api, getWithRetry } from './api';
import { supportMock } from './mocks/supportMock';

export const SUPPORT_CONTACT = {
  phoneDisplay: '+91 80 4568 9000',
  phoneHref: 'tel:+918045689000',
  email: 'support@nearfix.app',
  emailHref: 'mailto:support@nearfix.app?subject=NearFix%20Customer%20Support',
};

function normalizeTicket(t) {
  if (!t) return null;
  return {
    id: String(t.id ?? t.ticketId),
    subject: t.subject || '',
    message: t.message || '',
    bookingId: t.bookingId ? String(t.bookingId) : null,
    status: t.status || 'OPEN',
    createdAt: t.createdAt || new Date().toISOString(),
    lastReply: t.lastReply || null,
  };
}

export async function getFaqs({ signal } = {}) {
  if (USE_MOCKS) {
    return supportMock.getFaqs();
  }

  const { data } = await getWithRetry('/support/faqs', { signal });
  return Array.isArray(data)
    ? data.map((f, idx) => ({
        id: String(f.id ?? `faq-${idx}`),
        question: f.question || '',
        answer: f.answer || '',
      }))
    : [];
}

export async function getTickets({ signal } = {}) {
  if (USE_MOCKS) {
    return supportMock.getTickets();
  }

  const { data } = await getWithRetry('/support/tickets', { signal });
  const list = Array.isArray(data) ? data : data?.items || [];
  return list.map(normalizeTicket);
}

export async function submitTicket({ subject, message, bookingId = null }) {
  const cleanSubject = String(subject || '').trim();
  const cleanMessage = String(message || '').trim();

  if (USE_MOCKS) {
    return supportMock.submitTicket({
      subject: cleanSubject,
      message: cleanMessage,
      bookingId,
    });
  }

  const { data } = await api.post('/support/tickets', {
    subject: cleanSubject,
    message: cleanMessage,
    bookingId: bookingId
      ? Number.isNaN(Number(bookingId))
        ? bookingId
        : Number(bookingId)
      : null,
  });

  const ticket = normalizeTicket(data?.ticket || data);
  return {
    ticketId: String(data?.ticketId ?? ticket?.id ?? ''),
    ticket,
  };
}

export const supportService = {
  getFaqs,
  getTickets,
  submitTicket,
  SUPPORT_CONTACT,
};
