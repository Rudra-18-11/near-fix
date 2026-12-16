import { USE_MOCKS } from '../constants/config';
import { api } from './api';
import { paymentMock } from './mocks/paymentMock';

export async function initiatePayment({
  bookingId,
  method,
  amount,
  forceFail = false,
}) {
  if (USE_MOCKS) {
    return paymentMock.initiatePayment({ bookingId, method, amount, forceFail });
  }

  const { data } = await api.post('/payments/initiate', {
    bookingId: Number.isNaN(Number(bookingId)) ? bookingId : Number(bookingId),
    method,
    amount,
  });

  return {
    status: data?.status || 'FAILED',
    transactionId: data?.transactionId || null,
    message:
      data?.message ||
      (data?.status === 'SUCCESS'
        ? 'Payment authorized successfully.'
        : 'Payment could not be completed.'),
  };
}

export const paymentService = {
  initiatePayment,
};
