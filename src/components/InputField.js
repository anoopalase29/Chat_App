import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '../theme';
import { fontWeight, radius, spacing, typography } from '../theme/tokens';

export function InputField({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  keyboardType = 'default',
  autoCapitalize = 'none',
  autoComplete,
  error,
  helperText,
  leftIcon: LeftIcon,
  returnKeyType,
  onSubmitEditing,
  textContentType,
  style,
  inputStyle,
  editable = true,
}) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const { colors } = useTheme();
  const showPasswordToggle = secureTextEntry;
  const borderColor = error ? colors.error : colors.border;

  return (
    <View style={[styles.wrapper, style]}>
      {label ? <Text style={[styles.label, { color: colors.text }]}>{label}</Text> : null}
      <View style={[styles.inputRow, { backgroundColor: colors.surface, borderColor, opacity: editable ? 1 : 0.6 }]}>
        {LeftIcon ? <LeftIcon color={colors.textSecondary} size={19} style={styles.leftIcon} /> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textSecondary}
          secureTextEntry={showPasswordToggle && !passwordVisible}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoCorrect={false}
          textContentType={textContentType}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          editable={editable}
          style={[styles.input, { color: colors.text }, inputStyle]}
        />
        {showPasswordToggle ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
            accessibilityState={{ selected: passwordVisible }}
            hitSlop={10}
            onPress={() => setPasswordVisible((visible) => !visible)}
          >
            {passwordVisible ? <EyeOff size={19} color={colors.textSecondary} /> : <Eye size={19} color={colors.textSecondary} />}
          </Pressable>
        ) : null}
      </View>
      {error ? <Text accessibilityRole="alert" style={[styles.helper, { color: colors.error }]}>{error}</Text> : helperText ? <Text style={[styles.helper, { color: colors.textSecondary }]}>{helperText}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: spacing.lg },
  label: { fontSize: typography.footnote, fontWeight: fontWeight.semibold, marginBottom: spacing.sm },
  inputRow: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  leftIcon: { marginRight: spacing.sm },
  input: { flex: 1, fontSize: typography.body, height: '100%', minHeight: 52, paddingVertical: spacing.sm },
  helper: { fontSize: typography.caption, marginTop: spacing.xs },
});
