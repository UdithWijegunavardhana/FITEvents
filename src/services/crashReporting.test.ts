import * as Sentry from '@sentry/react-native';
import Config from 'react-native-config';
import {
  initCrashReporting,
  TEST_CRASH_MESSAGE,
  triggerTestCrash,
} from '@/services/crashReporting';

afterEach(() => {
  delete Config.SENTRY_DSN;
  delete Config.SENTRY_ENVIRONMENT;
  jest.clearAllMocks();
});

test('does not start Sentry when the environment has no DSN', () => {
  initCrashReporting();
  expect(Sentry.init).not.toHaveBeenCalled();
});

test('starts Sentry with the DSN and environment of the build', () => {
  Config.SENTRY_DSN = 'https://key@example.ingest.sentry.io/1';
  Config.SENTRY_ENVIRONMENT = 'uat';
  initCrashReporting();
  expect(Sentry.init).toHaveBeenCalledWith({
    dsn: 'https://key@example.ingest.sentry.io/1',
    environment: 'uat',
    sendDefaultPii: false,
  });
});

test('the test crash throws', () => {
  expect(triggerTestCrash).toThrow(TEST_CRASH_MESSAGE);
});
