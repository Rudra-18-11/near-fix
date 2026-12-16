export const PAYMENT_METHODS = [
  {
    id: 'upi',
    label: 'UPI',
    subtitle: 'GPay, PhonePe, Paytm or any UPI ID',
    icon: 'phone-portrait-outline',
    isPayAfterService: false,
  },
  {
    id: 'card',
    label: 'Credit / Debit Card',
    subtitle: 'Visa, Mastercard, RuPay with 3DS security',
    icon: 'card-outline',
    isPayAfterService: false,
  },
  {
    id: 'netbanking',
    label: 'Net Banking',
    subtitle: 'All major Indian banks supported',
    icon: 'business-outline',
    isPayAfterService: false,
  },
  {
    id: 'cash',
    label: 'Cash after service',
    subtitle: 'Pay cash or UPI QR once the work is done',
    icon: 'cash-outline',
    isPayAfterService: true,
  },
];

export const MOCK_COUPONS = [
  {
    code: 'NEARFIX50',
    type: 'flat',
    value: 50,
    minOrder: 199,
    description: 'Flat ₹50 off on orders above ₹199',
    expired: false,
  },
  {
    code: 'WELCOME10',
    type: 'percent',
    value: 10,
    maxDiscount: 200,
    minOrder: 249,
    description: '10% off up to ₹200 on first bookings',
    expired: false,
  },
  {
    code: 'SUMMER25',
    type: 'percent',
    value: 25,
    maxDiscount: 300,
    minOrder: 500,
    description: 'Seasonal offer (expired)',
    expired: true,
  },
];
