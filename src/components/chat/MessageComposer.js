import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Send } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { fontWeight, radius, spacing, typography } from '../../theme/tokens';

export function MessageComposer({ value, onChangeText, onSend, enabled = false, savingDraft = false, sending = false, draftError = '' }) {
  const { colors } = useTheme();
  const canSend = enabled && !sending && Boolean(value.trim());

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
      <View style={styles.row}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="Write a message…"
          placeholderTextColor={colors.textSecondary}
          multiline
          maxLength={4000}
          editable={!sending}
          accessibilityLabel="Message draft"
          style={[styles.input, { color: colors.text, backgroundColor: colors.input }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={enabled ? 'Send message' : 'Sending messages will be available soon'}
          accessibilityState={{ disabled: !canSend }}
          disabled={!canSend}
          onPress={canSend && onSend ? onSend : undefined}
          style={({ pressed }) => [styles.sendButton, { backgroundColor: canSend ? colors.primary : colors.input, opacity: pressed ? 0.8 : 1 }]}
        >
          <Send size={19} color={canSend ? colors.onPrimary : colors.textSecondary} />
        </Pressable>
      </View>
      <Text style={[styles.helper, { color: draftError ? colors.error : colors.textSecondary }]} accessibilityRole={draftError ? 'alert' : undefined}>
        {draftError || (sending ? 'Sending…' : savingDraft ? 'Saving draft…' : enabled ? 'Messages are private to this conversation.' : 'Drafts save on this device.')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  input: { flex: 1, minHeight: 46, maxHeight: 120, borderRadius: radius.lg, paddingHorizontal: spacing.lg, paddingTop: 13, paddingBottom: 12, fontSize: typography.body },
  sendButton: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  helper: { minHeight: 18, fontSize: 11, marginTop: spacing.xs, marginLeft: spacing.xs },
});
