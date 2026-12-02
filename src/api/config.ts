import { Platform } from 'react-native';
import Config from 'react-native-config';

const ANDROID_EMULATOR_HOST = '10.0.2.2';

function readEnv(
  name: 'API_BASE_URL' | 'AUTH_BASE_URL' | 'DEEP_LINK_SCHEME',
): string {
  const value = Config[name];
  if (!value) {
    throw new Error(`${name} is missing. Check the .env file for this build.`);
  }
  return value;
}

function toDeviceUrl(url: string): string {
  if (Platform.OS !== 'android') {
    return url;
  }
  return url.replace('//localhost', `//${ANDROID_EMULATOR_HOST}`);
}

export const API_BASE_URL = toDeviceUrl(readEnv('API_BASE_URL'));

export const AUTH_BASE_URL = readEnv('AUTH_BASE_URL');

export const DEEP_LINK_SCHEME = readEnv('DEEP_LINK_SCHEME');

export const API_TIMEOUT_MS = 10000;
