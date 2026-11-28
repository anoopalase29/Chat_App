import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '../theme';
import { fontWeight, radius, spacing } from '../theme/tokens';

const variants = {
  primary: { background: 'primary', foreground: 'onPrimary' },
  secondary: { background: 'input', foreground: 'primary' },
  ghost: { background: 'transparent', foreground: 'primary' },
  danger: { background: 'error', foreground: 'onPrimary' },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon: Icon,
  style,
  textStyle,
  accessibilityLabel,
}) {
  const { colors } = useTheme();
  const buttonVariant = variants[variant] || variants.primary;
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors[buttonVariant.background], opacity: isDisabled ? 0.55 : pressed ? 0.82 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors[buttonVariant.foreground]} />
      ) : (
        <>
          {Icon ? <Icon color={colors[buttonVariant.foreground]} size={18} strokeWidth={2.2} /> : null}
          <Text style={[styles.label, { color: colors[buttonVariant.foreground] }, textStyle]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 54,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  label: { fontSize: 15, fontWeight: fontWeight.bold },
});
