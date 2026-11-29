import React from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Paperclip, Send, X } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { fontWeight, radius, spacing, typography } from '../../theme/tokens';

export function MessageComposer({ value, onChangeText, onSend, enabled = false, savingDraft = false, sending = false, draftError = '', attachment = null, onChooseAttachment, onRemoveAttachment }) {
  const { colors } = useTheme();
  const canSend = enabled && !sending && (Boolean(value.trim()) || Boolean(attachment));

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
      {attachment ? (
        <View style={[styles.attachmentPreview, { backgroundColor: colors.input }]}>
          <Image source={{ uri: attachment.uri }} style={styles.previewImage} accessibilityLabel="Image attachment preview" />
          <View style={styles.previewInfo}>
            <Text style={[styles.previewTitle, { color: colors.text }]}>Photo ready to send</Text>
            <Text style={[styles.previewHint, { color: colors.textSecondary }]}>This is a local preview until you send it.</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Remove photo attachment" onPress={onRemoveAttachment} style={styles.removeAttachment}>
            <X size={18} color={colors.textSecondary} />
          </Pressable>
        </View>
      ) : null}
      <View style={styles.row}>
        {onChooseAttachment ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Attach an image" disabled={!enabled || sending} onPress={onChooseAttachment} style={[styles.attachButton, { backgroundColor: colors.input }]}>
            <Paperclip size={19} color={enabled ? colors.primary : colors.textSecondary} />
          </Pressable>
        ) : null}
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
  attachmentPreview: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, borderRadius: radius.md, marginBottom: spacing.sm },
  previewImage: { width: 54, height: 54, borderRadius: radius.sm },
  previewInfo: { flex: 1, gap: 3 },
  previewTitle: { fontSize: typography.footnote, fontWeight: fontWeight.semibold },
  previewHint: { fontSize: 11 },
  removeAttachment: { padding: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  attachButton: { width: 44, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minHeight: 46, maxHeight: 120, borderRadius: radius.lg, paddingHorizontal: spacing.lg, paddingTop: 13, paddingBottom: 12, fontSize: typography.body },
  sendButton: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  helper: { minHeight: 18, fontSize: 11, marginTop: spacing.xs, marginLeft: spacing.xs },
});
