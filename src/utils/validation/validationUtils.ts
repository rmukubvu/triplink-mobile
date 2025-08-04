/**
 * Validates an email address
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validates a password (minimum 8 characters, at least one letter and one number)
 */
export const isValidPassword = (password: string): boolean => {
  const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;
  return passwordRegex.test(password);
};

/**
 * Validates a phone number (simple validation)
 */
export const isValidPhoneNumber = (phoneNumber: string): boolean => {
  const phoneRegex = /^\+?[0-9]{10,15}$/;
  return phoneRegex.test(phoneNumber);
};

/**
 * Validates form fields and returns errors
 */
export const validateForm = (
  fields: Record<string, any>,
  rules: Record<string, (value: any) => boolean>,
  errorMessages: Record<string, string>
): Record<string, string> => {
  const errors: Record<string, string> = {};

  Object.keys(rules).forEach((field) => {
    const value = fields[field];
    const isValid = rules[field](value);

    if (!isValid) {
      errors[field] = errorMessages[field];
    }
  });

  return errors;
};