const MOCK_PAYMENT_DELAY_MS = 1000;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const paymentMock = {
  async initiatePayment({ method, forceFail = false }) {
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
        message:
          'Payment declined by your bank or UPI app. Please retry or change method.',
      };
    }

    const succeeded = Math.random() < 0.9;
    if (!succeeded) {
      return {
        status: 'FAILED',
        transactionId: null,
        message:
          'Transaction timed out at payment gateway. No money was deducted.',
      };
    }

    return {
      status: 'SUCCESS',
      transactionId: `TXN_${Date.now().toString(36).toUpperCase()}`,
      message: 'Payment authorized successfully.',
    };
  },
};
