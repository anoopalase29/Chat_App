export function isValidEmail(email = '') {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function getPasswordError(password = '') {
  if (password.length < 8) return 'Use at least 8 characters.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Include at least one letter and one number.';
  return '';
}

export function validateLogin(email, password) {
  return {
    email: isValidEmail(email) ? '' : 'Enter a valid email address.',
    password: password ? '' : 'Enter your password.',
  };
}

export function validateRegistration({ name, email, password, confirmPassword }) {
  return {
    name: name.trim() ? '' : 'Enter your name.',
    email: isValidEmail(email) ? '' : 'Enter a valid email address.',
    password: getPasswordError(password),
    confirmPassword: confirmPassword === password ? '' : 'Passwords do not match.',
  };
}
