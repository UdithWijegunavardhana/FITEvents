import { API_ERRORS } from '@/api/constants';
import { getErrorMessage, isNotFoundError, type ApiError } from '@/api/errors';

describe('getErrorMessage', () => {
  test('falls back to the generic message when there is no error', () => {
    expect(getErrorMessage(undefined)).toBe(API_ERRORS.generic);
  });

  test('uses the message of a serialized error', () => {
    expect(getErrorMessage({ message: 'Boom' })).toBe('Boom');
  });

  test('falls back to the generic message for a serialized error without a message', () => {
    expect(getErrorMessage({ name: 'Error' })).toBe(API_ERRORS.generic);
  });

  test('explains a network failure', () => {
    expect(getErrorMessage({ status: 'FETCH_ERROR', error: 'x' })).toBe(
      API_ERRORS.network,
    );
  });

  test('explains a timeout', () => {
    expect(getErrorMessage({ status: 'TIMEOUT_ERROR', error: 'x' })).toBe(
      API_ERRORS.timeout,
    );
  });

  test.each([500, 503])('hides the details of a %i response', status => {
    expect(getErrorMessage({ status, data: { message: 'secret' } })).toBe(
      API_ERRORS.server,
    );
  });

  test('shows the message the server sent for a 4xx response', () => {
    expect(
      getErrorMessage({
        status: 400,
        data: { message: 'Invalid credentials' },
      }),
    ).toBe('Invalid credentials');
  });

  test('falls back to the generic message when a 4xx response has no usable message', () => {
    expect(getErrorMessage({ status: 400, data: undefined })).toBe(
      API_ERRORS.generic,
    );
    expect(getErrorMessage({ status: 400, data: 'plain text' })).toBe(
      API_ERRORS.generic,
    );
    expect(getErrorMessage({ status: 400, data: { message: 42 } })).toBe(
      API_ERRORS.generic,
    );
  });

  test('falls back to the generic message for other fetch errors', () => {
    expect(
      getErrorMessage({
        status: 'PARSING_ERROR',
        originalStatus: 200,
        data: '<html>',
        error: 'x',
      }),
    ).toBe(API_ERRORS.generic);
    expect(getErrorMessage({ status: 'CUSTOM_ERROR', error: 'x' })).toBe(
      API_ERRORS.generic,
    );
  });
});

describe('isNotFoundError', () => {
  test('is true only for a 404 response', () => {
    expect(isNotFoundError({ status: 404, data: null })).toBe(true);
    expect(isNotFoundError({ status: 500, data: null })).toBe(false);
    expect(isNotFoundError({ status: 'FETCH_ERROR', error: 'x' })).toBe(false);
  });

  test('is false when there is no error or a serialized error', () => {
    const noError: ApiError = undefined;
    expect(isNotFoundError(noError)).toBe(false);
    expect(isNotFoundError({ message: 'Not found' })).toBe(false);
  });
});
