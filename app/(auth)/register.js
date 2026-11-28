import React, { useState } from 'react';
import { Link } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text } from 'react-native';
import { Button, InputField, Screen } from '../../src/components';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/theme';
import { validateRegistration } from '../../src/utils/validation';

export default function RegisterScreen() {
  const { colors } = useTheme();
  const { createAccount } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    const nextErrors = validateRegistration({ name, email, password, confirmPassword });
    setErrors(nextErrors);
    setFormError('');
    if (Object.values(nextErrors).some(Boolean)) return;

    setLoading(true);
    try {
      await createAccount({ name: name.trim(), email: email.trim(), password });
    } catch (error) {
      setFormError(error?.message || 'Unable to create your account. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen safe={false}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={[styles.heading, { color: colors.text }]}>Create your account</Text>
          <Text style={[styles.subheading, { color: colors.textSecondary }]}>A little space for all your conversations.</Text>
          <InputField label="Full name" value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" autoComplete="name" textContentType="name" error={errors.name} />
          <InputField label="Email address" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" error={errors.email} />
          <InputField label="Password" value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry autoComplete="new-password" textContentType="newPassword" helperText="Use 8 or more characters, with a letter and a number." error={errors.password} />
          <InputField label="Confirm password" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Repeat your password" secureTextEntry autoComplete="new-password" textContentType="newPassword" error={errors.confirmPassword} />
          {formError ? <Text accessibilityRole="alert" style={[styles.formError, { color: colors.error }]}>{formError}</Text> : null}
          <Button title="Create account" loading={loading} onPress={handleSubmit} />
          <Text style={[styles.footer, { color: colors.textSecondary }]}>Already have an account? <Link href="/(auth)/login" style={{ color: colors.primary, fontWeight: '700' }}>Sign in</Link></Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 26, paddingVertical: 30 },
  heading: { fontSize: 27, fontWeight: '800', letterSpacing: -0.8 },
  subheading: { fontSize: 14, marginTop: 7, marginBottom: 25 },
  formError: { fontSize: 13, lineHeight: 19, marginBottom: 14 },
  footer: { textAlign: 'center', marginTop: 24, fontSize: 13 },
});
