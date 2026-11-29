import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Settings2 } from 'lucide-react-native';
import { Camera, ImagePlus, RefreshCw } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { Avatar, Button, InputField, LoadingView, Screen } from '../../src/components';
import { useAuth } from '../../src/context/AuthContext';
import { getUserProfile, saveUserProfile } from '../../src/services/userService';
import { useTheme } from '../../src/theme';
import { fontWeight, radius, spacing, typography } from '../../src/theme/tokens';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export default function ProfileScreen() {
  const { colors } = useTheme();
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState(user);
  const [name, setName] = useState(user?.name || '');
  const [photoAsset, setPhotoAsset] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [error, setError] = useState('');
  const [nameError, setNameError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  const loadProfile = useCallback(async (active) => {
    setLoading(true);
    setError('');
    try {
      const savedProfile = await getUserProfile(user.uid);
      if (!active()) return;
      const nextProfile = savedProfile || user;
      setProfile(nextProfile);
      setName(nextProfile.name || '');
    } catch (loadError) {
      if (active()) setError(loadError?.message || 'Could not load your profile.');
    } finally {
      if (active()) setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let isActive = true;
    loadProfile(() => isActive);
    return () => { isActive = false; };
  }, [loadProfile, retryCount]);

  const showPermissionHelp = (permission, feature) => {
    const message = permission.canAskAgain
      ? `Allow access to your ${feature} to choose a profile photo.`
      : `Access to your ${feature} is turned off. Enable it in Settings to choose a profile photo.`;
    const buttons = [{ text: 'Not now', style: 'cancel' }];
    if (!permission.canAskAgain) {
      buttons.push({ text: 'Open Settings', onPress: () => Linking.openSettings().catch(() => {}) });
    }
    Alert.alert('Permission needed', message, buttons);
  };

  async function choosePhoto(source) {
    setMediaBusy(true);
    try {
      const permission = source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showPermissionHelp(permission, source === 'camera' ? 'camera' : 'photo library');
        return;
      }

      const options = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.75, base64: true };
      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);

      if (result.canceled) return;
      const asset = result.assets?.[0];
      if (!asset?.uri || !asset.base64) {
        Alert.alert('Photo unavailable', 'The selected photo could not be opened. Please choose another one.');
        return;
      }
      if (asset.fileSize && asset.fileSize > MAX_IMAGE_BYTES) {
        Alert.alert('Photo too large', 'Choose a photo smaller than 5 MB.');
        return;
      }
      setPhotoAsset(asset);
      setError('');
    } catch (pickerError) {
      Alert.alert('Could not open photos', pickerError?.message || 'Please try again or choose a photo from your library.');
    } finally {
      setMediaBusy(false);
    }
  }

  async function handleSave() {
    const cleanName = name.trim();
    if (!cleanName) {
      setNameError('Enter your name.');
      return;
    }
    if (cleanName.length > 80) {
      setNameError('Keep your name under 80 characters.');
      return;
    }

    setNameError('');
    setError('');
    setSaving(true);
    try {
      const updatedProfile = await saveUserProfile(user.uid, { name: cleanName, photoAsset });
      setProfile(updatedProfile);
      setPhotoAsset(null);
      refreshUser();
    } catch (saveError) {
      setError(saveError?.message || 'Could not save your profile. Check your connection and retry.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingView label="Loading your profile…" />;

  const visiblePhoto = photoAsset?.uri || profile?.photoURL || user?.photoURL;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.headingRow}>
          <Text style={[styles.heading, { color: colors.text }]}>Your profile</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Open settings" onPress={() => router.push('/settings')} style={[styles.settingsButton, { backgroundColor: colors.surface }]}>
            <Settings2 size={20} color={colors.text} />
          </Pressable>
        </View>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Make it easy for your people to recognize you.</Text>

        <View style={[styles.photoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.photoRow}>
            {photoAsset ? (
              <Image source={{ uri: photoAsset.uri }} style={[styles.previewImage, { borderColor: colors.primary }]} accessibilityLabel="Selected profile photo preview" />
            ) : (
              <Avatar name={profile?.name || user?.name} uri={visiblePhoto} size={84} />
            )}
            <View style={styles.photoText}>
              <Text style={[styles.photoTitle, { color: colors.text }]}>{photoAsset ? 'Photo preview' : 'Profile photo'}</Text>
              <Text style={[styles.photoHint, { color: colors.textSecondary }]}>{photoAsset ? 'This photo is temporary until you save.' : 'Take a new photo or choose one from your library.'}</Text>
            </View>
          </View>
          <View style={styles.photoActions}>
            <Button title="Take photo" icon={Camera} variant="secondary" onPress={() => choosePhoto('camera')} disabled={mediaBusy || saving} style={styles.photoButton} />
            <Button title="Choose photo" icon={ImagePlus} variant="ghost" onPress={() => choosePhoto('library')} disabled={mediaBusy || saving} style={styles.photoButton} />
          </View>
          {photoAsset ? <Pressable accessibilityRole="button" onPress={() => setPhotoAsset(null)} style={styles.cancelPreview}><Text style={{ color: colors.textSecondary }}>Discard photo preview</Text></Pressable> : null}
        </View>

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: colors.surface, borderColor: colors.error }]}>
            <Text accessibilityRole="alert" style={[styles.errorText, { color: colors.error }]}>{error}</Text>
            <Pressable accessibilityRole="button" onPress={() => setRetryCount((count) => count + 1)} style={styles.retryButton}>
              <RefreshCw size={16} color={colors.primary} /><Text style={{ color: colors.primary, fontWeight: '700' }}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <InputField label="Full name" value={name} onChangeText={(value) => { setName(value); setNameError(''); }} placeholder="Your name" autoCapitalize="words" autoComplete="name" textContentType="name" error={nameError} />
          <Text style={[styles.label, { color: colors.text }]}>Email address</Text>
          <Text style={[styles.email, { color: colors.textSecondary }]}>{profile?.email || user?.email || 'No email provided'}</Text>
          <Button title="Save profile" onPress={handleSave} loading={saving} disabled={mediaBusy} style={styles.saveButton} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xxxl },
  heading: { fontSize: typography.display, fontWeight: fontWeight.heavy, letterSpacing: -1 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  settingsButton: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  subtitle: { fontSize: typography.body, lineHeight: 22, marginTop: spacing.xs, marginBottom: spacing.xl },
  photoCard: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  previewImage: { width: 84, height: 84, borderRadius: 42, borderWidth: 2 },
  photoText: { flex: 1, gap: spacing.xs },
  photoTitle: { fontSize: typography.bodyLarge, fontWeight: fontWeight.bold },
  photoHint: { fontSize: typography.footnote, lineHeight: 18 },
  photoActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  photoButton: { flex: 1, minHeight: 48, paddingHorizontal: spacing.sm },
  cancelPreview: { alignSelf: 'center', paddingTop: spacing.md },
  formCard: { borderWidth: 1, borderRadius: radius.lg, padding: spacing.lg },
  label: { fontSize: typography.footnote, fontWeight: fontWeight.semibold, marginBottom: spacing.xs },
  email: { fontSize: typography.body, marginBottom: spacing.xl },
  saveButton: { marginTop: spacing.xs },
  errorBox: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.lg },
  errorText: { fontSize: typography.footnote, lineHeight: 19 },
  retryButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.md, paddingVertical: spacing.xs },
});
