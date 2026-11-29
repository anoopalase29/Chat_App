import React, { useEffect, useMemo, useState } from 'react';
import { Alert, AppState, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router, Redirect } from 'expo-router';
import { Bell, ChevronLeft, LogOut, Moon, Sun } from 'lucide-react-native';
import { Button, LoadingView, Screen } from '../src/components';
import { useAuth } from '../src/context/AuthContext';
import { disableMessageNotifications, enableMessageNotifications, Notifications } from '../src/services/notificationService';
import { getStoredJSON, setStoredJSON } from '../src/services/storageService';
import { useTheme } from '../src/theme';
import { fontWeight, radius, spacing, typography } from '../src/theme/tokens';

function SettingRow({ icon: Icon, label, description, colors, control }) {
  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <View style={[styles.iconWrap, { backgroundColor: colors.input }]}><Icon size={19} color={colors.primary} /></View>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: colors.text }]}>{label}</Text>
        {description ? <Text style={[styles.rowDescription, { color: colors.textSecondary }]}>{description}</Text> : null}
      </View>
      {control}
    </View>
  );
}

export default function SettingsScreen() {
  const { user, loading, signOut } = useAuth();
  const { colors, mode, toggleTheme } = useTheme();
  const preferencesKey = useMemo(() => `chat-app:settings:${user?.uid || 'guest'}`, [user?.uid]);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [preferencesReady, setPreferencesReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    getStoredJSON(preferencesKey, { notificationsEnabled: false }).then((preferences) => {
      if (active) setNotificationsEnabled(Boolean(preferences?.notificationsEnabled));
    }).catch(() => {
      if (active) setError('Could not load your saved settings.');
    }).finally(() => {
      if (active) setPreferencesReady(true);
    });
    return () => { active = false; };
  }, [preferencesKey]);

  useEffect(() => {
    if (!preferencesReady || !user?.uid || !notificationsEnabled) return undefined;
    let active = true;
    const verifyPermission = async () => {
      const permission = await Notifications.getPermissionsAsync();
      if (!permission.granted && active) {
        await disableMessageNotifications(user.uid).catch(() => {});
        setNotificationsEnabled(false);
        await setStoredJSON(preferencesKey, { notificationsEnabled: false }).catch(() => {});
      }
    };
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') verifyPermission().catch(() => {});
    });
    verifyPermission().catch(() => {});
    return () => {
      active = false;
      subscription.remove();
    };
  }, [notificationsEnabled, preferencesKey, preferencesReady, user?.uid]);

  if (loading || !preferencesReady) return <LoadingView label="Loading settings…" />;
  if (!user) return <Redirect href="/(auth)/login" />;

  const updateNotificationPreference = async (nextValue) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (nextValue) {
        const result = await enableMessageNotifications(user.uid);
        if (!result.enabled) {
          setNotificationsEnabled(false);
          await setStoredJSON(preferencesKey, { notificationsEnabled: false });
          Alert.alert(
            'Notifications are off',
            result.canAskAgain
              ? 'Allow notifications when your device asks so you can receive new message alerts.'
              : 'Notifications are blocked for Chat App. Open device settings to enable them.',
            result.canAskAgain ? [{ text: 'OK' }] : [
              { text: 'Not now', style: 'cancel' },
              { text: 'Open Settings', onPress: () => Linking.openSettings().catch(() => {}) },
            ],
          );
          return;
        }
        setNotificationsEnabled(true);
        await setStoredJSON(preferencesKey, { notificationsEnabled: true });
      } else {
        await disableMessageNotifications(user.uid);
        setNotificationsEnabled(false);
        await setStoredJSON(preferencesKey, { notificationsEnabled: false });
      }
    } catch (settingError) {
      setError(settingError?.message || 'Could not update notifications. Check your connection and retry.');
    } finally {
      setBusy(false);
    }
  };

  const confirmSignOut = () => Alert.alert('Sign out?', 'You can sign back in with your email and password.', [
    { text: 'Cancel', style: 'cancel' },
    {
      text: 'Sign out',
      style: 'destructive',
      onPress: async () => {
        setBusy(true);
        setError('');
        try {
          await signOut();
          router.replace('/(auth)/login');
        } catch (signOutError) {
          setError(signOutError?.message || 'Could not sign out. Try again.');
        } finally {
          setBusy(false);
        }
      },
    },
  ]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={() => router.back()} style={[styles.backButton, { backgroundColor: colors.surface }]}>
            <ChevronLeft size={22} color={colors.text} />
          </Pressable>
          <View style={styles.headerText}>
            <Text style={[styles.heading, { color: colors.text }]}>Settings</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Make Chat App feel right for you.</Text>
          </View>
        </View>

        <View style={[styles.accountCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.primary }]}>ACCOUNT</Text>
          <Text style={[styles.accountName, { color: colors.text }]}>{user.name}</Text>
          <Text style={[styles.accountEmail, { color: colors.textSecondary }]}>{user.email}</Text>
        </View>

        <View style={[styles.settingsCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.primary }]}>PREFERENCES</Text>
          <SettingRow
            icon={mode === 'dark' ? Moon : Sun}
            label="Dark appearance"
            description={mode === 'dark' ? 'Comfortable in low light' : 'Bright and easy to read'}
            colors={colors}
            control={<Switch value={mode === 'dark'} onValueChange={toggleTheme} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.surface} accessibilityLabel="Toggle dark appearance" />}
          />
          <SettingRow
            icon={Bell}
            label="Message notifications"
            description={notificationsEnabled ? 'Alerts are enabled on this device' : 'Get an alert when someone messages you'}
            colors={colors}
            control={<Switch value={notificationsEnabled} onValueChange={updateNotificationPreference} disabled={busy} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.surface} accessibilityLabel="Toggle message notifications" />}
          />
        </View>

        {error ? <Text accessibilityRole="alert" style={[styles.errorText, { color: colors.error }]}>{error}</Text> : null}

        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.primary }]}>ABOUT</Text>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>Chat App keeps drafts on this device and syncs messages with your private conversations.</Text>
        </View>

        <Button title="Sign out" icon={LogOut} variant="secondary" onPress={confirmSignOut} disabled={busy} style={styles.logoutButton} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.xxxl },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xl },
  backButton: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1 },
  heading: { fontSize: typography.display, fontWeight: fontWeight.heavy, letterSpacing: -1 },
  subtitle: { fontSize: typography.footnote, marginTop: spacing.xs },
  accountCard: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg },
  accountName: { fontSize: typography.titleSmall, fontWeight: fontWeight.bold, marginTop: spacing.sm },
  accountEmail: { fontSize: typography.footnote, marginTop: spacing.xs },
  settingsCard: { borderWidth: 1, borderRadius: radius.lg, paddingHorizontal: spacing.lg, paddingTop: spacing.lg, marginBottom: spacing.lg },
  sectionLabel: { fontSize: typography.caption, fontWeight: fontWeight.bold, letterSpacing: 1.1 },
  row: { minHeight: 80, flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  iconWrap: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, gap: 4 },
  rowTitle: { fontSize: typography.body, fontWeight: fontWeight.semibold },
  rowDescription: { fontSize: typography.caption, lineHeight: 16 },
  infoCard: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg },
  infoText: { fontSize: typography.footnote, lineHeight: 20, marginTop: spacing.sm },
  errorText: { fontSize: typography.footnote, lineHeight: 20, marginBottom: spacing.md },
  logoutButton: { marginTop: spacing.xs },
});
