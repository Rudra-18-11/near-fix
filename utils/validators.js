export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function normalizeIndianPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

export function isValidPhone(phone) {
  const digits = normalizeIndianPhone(phone);
  return /^[6-9]\d{9}$/.test(digits);
}

export function isValidPassword(password) {
  return String(password || '').length >= 6;
}

export function isValidOtp(otp) {
  return /^\d{6}$/.test(String(otp || '').trim());
}

export function isValidPincode(pincode) {
  return /^\d{6}$/.test(String(pincode || '').trim());
}

export function passwordStrength(password) {
  const value = String(password || '');
  if (!value) {
    return { score: 0, label: 'Empty', hint: 'Use at least 6 characters with a number' };
  }
  let score = 0;
  if (value.length >= 6) score += 1;
  if (value.length >= 8) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;

  if (score <= 1) {
    return { score: 1, label: 'Weak', hint: 'Add numbers or uppercase letters (6+ chars)' };
  }
  if (score <= 3) {
    return { score: 2, label: 'Fair', hint: 'Good — add a special symbol to make it strong' };
  }
  return { score: 3, label: 'Strong', hint: 'Strong password' };
}

export function validateLoginForm({ identifier, password }) {
  const errors = {};
  const trimmedId = String(identifier || '').trim();
  const trimmedPwd = String(password || '').trim();

  if (!trimmedId) {
    errors.identifier = 'Enter your phone number or email';
  } else if (trimmedId.includes('@')) {
    if (!isValidEmail(trimmedId)) {
      errors.identifier = 'Enter a valid email address';
    }
  } else if (!isValidPhone(trimmedId)) {
    errors.identifier = 'Enter a valid 10-digit mobile number or email';
  }

  if (!trimmedPwd) {
    errors.password = 'Enter your password';
  } else if (!isValidPassword(trimmedPwd)) {
    errors.password = 'Password must be at least 6 characters';
  }

  return errors;
}

export function validateSignupForm({
  name,
  phone,
  email,
  password,
  confirmPassword,
  acceptedTerms,
}) {
  const errors = {};
  const trimmedName = String(name || '').trim();
  const trimmedEmail = String(email || '').trim();
  const trimmedPwd = String(password || '').trim();
  const trimmedConfirm = String(confirmPassword || '').trim();

  if (trimmedName.length < 2) {
    errors.name = 'Enter your full name (min 2 characters)';
  }
  if (!isValidPhone(phone)) {
    errors.phone = 'Enter a valid 10-digit mobile number';
  }
  if (!isValidEmail(trimmedEmail)) {
    errors.email = 'Enter a valid email address';
  }
  if (!isValidPassword(trimmedPwd)) {
    errors.password = 'Password must be at least 6 characters';
  }
  if (!trimmedConfirm) {
    errors.confirmPassword = 'Confirm your password';
  } else if (trimmedPwd !== trimmedConfirm) {
    errors.confirmPassword = 'Passwords do not match';
  }
  if (!acceptedTerms) {
    errors.acceptedTerms = 'Please accept the Terms & Conditions to continue';
  }

  return errors;
}
