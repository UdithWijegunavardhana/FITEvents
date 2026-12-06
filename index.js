import { AppRegistry } from 'react-native';
import { App } from '@/app/App';
import { initCrashReporting } from '@/services/crashReporting';
import { registerBackgroundNotificationHandler } from '@/services/notifications';
import { name as appName } from './app.json';

initCrashReporting();
registerBackgroundNotificationHandler();

AppRegistry.registerComponent(appName, () => App);
