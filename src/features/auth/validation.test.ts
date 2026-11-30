import { SIGN_IN_ERRORS } from '@/features/auth/constants';
import { passwordRules, usernameRules } from '@/features/auth/validation';

describe('usernameRules', () => {
  test('requires a username', () => {
    expect(usernameRules.required).toBe(SIGN_IN_ERRORS.usernameRequired);
  });

  test('requires at least 4 characters', () => {
    expect(usernameRules.minLength).toEqual({
      value: 4,
      message: SIGN_IN_ERRORS.usernameMinLength,
    });
  });
});

describe('passwordRules', () => {
  test('requires a password', () => {
    expect(passwordRules.required).toBe(SIGN_IN_ERRORS.passwordRequired);
  });

  test('requires at least 6 characters', () => {
    expect(passwordRules.minLength).toEqual({
      value: 6,
      message: SIGN_IN_ERRORS.passwordMinLength,
    });
  });

  test('requires at least one letter', () => {
    const { value, message } = passwordRules.pattern;

    expect(message).toBe(SIGN_IN_ERRORS.passwordLetter);
    expect(value.test('123456')).toBe(false);
    expect(value.test('!!!!!!')).toBe(false);
    expect(value.test('123a56')).toBe(true);
    expect(value.test('emilyspass')).toBe(true);
  });
});
