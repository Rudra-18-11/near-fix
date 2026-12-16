import { isBackendConfigured } from '../constants/config';
import { api } from './api';

const MOCK_PAYMENT_DELAY_MS = 1100;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function initiatePayment({
  bookingId,
  method,
  amount,
  forceFail = false,
}) {
  if (isBackendConfigured) {
    const { data } = await api.post('/api/payments/initiate', {
      bookingId,
      method,
      amount,
    });
    return data;
  }

  await wait(MOCK_PAYMENT_DELAY_MS);

  if (method === 'cash') {
    return {
      status: 'SUCCESS',
      transactionId: `COD_${Date.now().toString(36).toUpperCase()}`,
      message: 'Pay after service confirmed.',
    };
  }

  if (forceFail) {
    return {
      status: 'FAILED',
      transactionId: null,
      message: 'Payment declined by your bank or UPI app. Please retry or change method.',
    };
  }

  // ~90% simulated success rate
  const succeeded = Math.random() < 0.9;
  if (!succeeded) {
    return {
      status: 'FAILED',
      transactionId: null,
      message: 'Transaction timed out at payment gateway. No money was deducted.',
    };
  }

  return {
    status: 'SUCCESS',
    transactionId: `TXN_${Date.now().toString(36).toUpperCase()}`,
    message: 'Payment authorized successfully.',
  };
}

export const paymentService = {
  initiatePayment,
};
