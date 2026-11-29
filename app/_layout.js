import { router, Stack } from 'expo-router';
import { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../src/context/AuthContext';
import { ThemeProvider, useTheme } from '../src/theme';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function AppNavigator() {
  const { mode } = useTheme();
  const handledNotifications = useRef(new Set());

  useEffect(() => {
    const openChatFromResponse = (response) => {
      if (!response) return;
      const identifier = response.notification?.request?.identifier;
      if (identifier && handledNotifications.current.has(identifier)) return;
      if (identifier) handledNotifications.current.add(identifier);
      const chatId = response.notification?.request?.content?.data?.chatId;
      if (typeof chatId === 'string' && chatId) {
        router.push({ pathname: '/chat/[chatId]', params: { chatId } });
      }
    };

    const subscription = Notifications.addNotificationResponseReceivedListener(openChatFromResponse);
    Notifications.getLastNotificationResponseAsync().then(openChatFromResponse).catch(() => {});
    return () => subscription.remove();
  }, []);

  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="chat/[chatId]" options={{ presentation: 'card' }} />
        <Stack.Screen name="settings" options={{ presentation: 'card' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <AppNavigator />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
