import * as Sentry from '@sentry/react-native';
import Config from 'react-native-config';

export const TEST_CRASH_MESSAGE = 'Test crash from the Profile screen';

export function initCrashReporting() {
  const dsn = Config.SENTRY_DSN;
  if (!dsn) {
    return;
  }
  Sentry.init({
    dsn,
    environment: Config.SENTRY_ENVIRONMENT,
    sendDefaultPii: false,
  });
}

export function triggerTestCrash(): never {
  throw new Error(TEST_CRASH_MESSAGE);
}
