import React, { useState } from 'react';
import { Link } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MessageCircle } from 'lucide-react-native';
import { Button, InputField, Screen } from '../../src/components';
import { useAuth } from '../../src/context/AuthContext';
import { useTheme } from '../../src/theme';
import { isValidEmail, validateLogin } from '../../src/utils/validation';

export default function LoginScreen() {
  const { colors } = useTheme();
  const { signIn, sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [formNotice, setFormNotice] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    const nextErrors = validateLogin(email, password);
    setErrors(nextErrors);
    setFormError('');
    setFormNotice('');
    if (Object.values(nextErrors).some(Boolean)) return;

    setLoading(true);
    try {
      await signIn(email.trim(), password);
    } catch (error) {
      setFormError(error?.message || 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setFormError('');
    setFormNotice('');
    if (!isValidEmail(email)) {
      setErrors((current) => ({ ...current, email: 'Enter your email above to reset your password.' }));
      return;
    }
    setLoading(true);
    try {
      await sendPasswordReset(email.trim());
      setFormNotice('If an account exists for this email, a reset link will be sent.');
    } catch (error) {
      setFormError(error?.message || 'Unable to request a password reset.');
    } finally {
      setLoading(false);
    }
  }

  function updateEmail(value) {
    setEmail(value);
    setErrors((current) => ({ ...current, email: '' }));
    setFormError('');
    setFormNotice('');
  }

  function updatePassword(value) {
    setPassword(value);
    setErrors((current) => ({ ...current, password: '' }));
    setFormError('');
    setFormNotice('');
  }

  return (
    <Screen safe={false}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <View style={[styles.logo, { backgroundColor: colors.primary }]}><MessageCircle color={colors.onPrimary} size={26} strokeWidth={2.4} /></View>
            <Text style={[styles.brandName, { color: colors.text }]}>hello, there.</Text>
            <Text style={[styles.tagline, { color: colors.textSecondary }]}>Your conversations, all in one place.</Text>
          </View>

          <View>
            <Text style={[styles.heading, { color: colors.text }]}>Welcome back</Text>
            <Text style={[styles.subheading, { color: colors.textSecondary }]}>Sign in to continue chatting.</Text>
            <InputField label="Email address" value={email} onChangeText={updateEmail} placeholder="you@example.com" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" error={errors.email} />
            <InputField label="Password" value={password} onChangeText={updatePassword} placeholder="Enter your password" secureTextEntry autoComplete="current-password" textContentType="password" error={errors.password} returnKeyType="done" onSubmitEditing={handleSubmit} />
            <Pressable onPress={handleForgotPassword} disabled={loading} style={styles.forgot} accessibilityRole="button">
              <Text style={{ color: colors.primary, fontSize: 13, fontWeight: '700' }}>Forgot password?</Text>
            </Pressable>
            {formError ? <Text accessibilityRole="alert" style={[styles.formError, { color: colors.error }]}>{formError}</Text> : null}
            {formNotice ? <Text accessibilityRole="status" style={[styles.formError, { color: colors.success }]}>{formNotice}</Text> : null}
            <Button title="Sign in" loading={loading} onPress={handleSubmit} />
            <Text style={[styles.footer, { color: colors.textSecondary }]}>New to Chat App? <Link href="/(auth)/register" style={{ color: colors.primary, fontWeight: '700' }}>Create an account</Link></Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 26, paddingVertical: 30 },
  brand: { alignItems: 'center', marginBottom: 38 },
  logo: { width: 56, height: 56, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  brandName: { fontSize: 26, fontWeight: '800', letterSpacing: -0.8 },
  tagline: { fontSize: 13, marginTop: 6 },
  heading: { fontSize: 27, fontWeight: '800', letterSpacing: -0.8 },
  subheading: { fontSize: 14, marginTop: 7, marginBottom: 25 },
  forgot: { alignSelf: 'flex-end', paddingVertical: 4, marginTop: -6, marginBottom: 18 },
  formError: { fontSize: 13, lineHeight: 19, marginBottom: 14 },
  footer: { textAlign: 'center', marginTop: 24, fontSize: 13 },
});
