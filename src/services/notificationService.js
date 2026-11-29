import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { registerDeviceToken, unregisterDeviceToken } from './chatService';

const INSTALLATION_KEY = 'chat-app:installation-id';

export async function enableMessageNotifications(uid) {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;
  if (!projectId) throw new Error('Add your Expo EAS project ID as EXPO_PUBLIC_EAS_PROJECT_ID in .env, then restart Expo.');

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('messages', {
      name: 'Messages',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#5B6CFF',
    });
  }

  const permission = await Notifications.getPermissionsAsync();
  const permissionResult = permission.granted ? permission : await Notifications.requestPermissionsAsync();
  if (!permissionResult.granted) {
    await unregisterDeviceToken(uid, await getInstallationId()).catch(() => {});
    return { enabled: false, canAskAgain: permissionResult.canAskAgain };
  }

  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  await registerDeviceToken(uid, await getInstallationId(), token, Platform.OS);
  return { enabled: true };
}

export async function disableMessageNotifications(uid) {
  const installationId = await getInstallationId();
  await unregisterDeviceToken(uid, installationId);
}

async function getInstallationId() {
  const storedId = await AsyncStorage.getItem(INSTALLATION_KEY);
  if (storedId) return storedId;
  const newId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14)}`;
  await AsyncStorage.setItem(INSTALLATION_KEY, newId);
  return newId;
}

export { Notifications };
