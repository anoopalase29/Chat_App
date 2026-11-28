import React, { useState } from 'react';
import { Link } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { Button, InputField, Screen } from '../../src/components';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/theme';
import { isValidEmail } from '../../src/utils/validation';

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const { sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setError('');
    setMessage('');
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordReset(email.trim());
      setMessage('If an account exists for this email, a reset link will be sent.');
    } catch (requestError) {
      setError(requestError?.message || 'Unable to request a password reset.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen safe={false}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={[styles.heading, { color: colors.text }]}>Reset password</Text>
          <Text style={[styles.subheading, { color: colors.textSecondary }]}>Enter your account email and we’ll send a reset link.</Text>
          <InputField label="Email address" value={email} onChangeText={(value) => { setEmail(value); setError(''); setMessage(''); }} placeholder="you@example.com" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" error={error} />
          {message ? <Text accessibilityRole="status" style={[styles.message, { color: colors.success }]}>{message}</Text> : null}
          <Button title="Send reset link" loading={loading} onPress={handleSubmit} />
          <Link href="/(auth)/login" style={{ color: colors.primary, textAlign: 'center', marginTop: 24 }}>Back to sign in</Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 26, paddingVertical: 30 },
  heading: { fontSize: 27, fontWeight: '800', letterSpacing: -0.8 },
  subheading: { fontSize: 14, lineHeight: 21, marginTop: 7, marginBottom: 25 },
  message: { fontSize: 13, lineHeight: 19, marginBottom: 14 },
});
