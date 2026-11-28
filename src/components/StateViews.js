import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { MessageCircle } from 'lucide-react-native';
import { useTheme } from '../theme';
import { fontWeight, radius, spacing, typography } from '../theme/tokens';

export function LoadingView({ label = 'Loading…', fullScreen = true }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.loading, fullScreen ? styles.fullScreen : null, { backgroundColor: colors.background }]} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator size="large" color={colors.primary} />
      {label ? <Text style={[styles.loadingLabel, { color: colors.textSecondary }]}>{label}</Text> : null}
    </View>
  );
}

export function EmptyState({ title, description, icon: Icon = MessageCircle, action }) {
  const { colors } = useTheme();
  return (
    <View style={styles.empty}>
      <View style={[styles.iconWrap, { backgroundColor: colors.input }]}><Icon color={colors.primary} size={30} strokeWidth={1.8} /></View>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      {description ? <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text> : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  fullScreen: { flex: 1 },
  loadingLabel: { fontSize: typography.footnote, marginTop: spacing.md },
  empty: { alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  iconWrap: { width: 68, height: 68, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  title: { fontSize: typography.titleSmall, fontWeight: fontWeight.bold, textAlign: 'center' },
  description: { fontSize: typography.body, lineHeight: 22, textAlign: 'center', maxWidth: 280, marginTop: spacing.sm },
  action: { marginTop: spacing.xl, alignSelf: 'stretch' },
});
