import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Check, CheckCheck, Clock3, CircleAlert } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { fontWeight, radius, spacing, typography } from '../../theme/tokens';
import { formatChatTime } from '../../utils/chatFormatting';

export function MessageBubble({ message, isOwn }) {
  const { colors } = useTheme();
  const backgroundColor = isOwn ? colors.bubbleOutgoing : colors.bubbleIncoming;
  const foregroundColor = isOwn ? colors.onPrimary : colors.text;
  const statusColor = isOwn ? 'rgba(255,255,255,0.78)' : colors.textSecondary;

  let StatusIcon = null;
  if (isOwn && message.status === 'sending') StatusIcon = Clock3;
  if (isOwn && message.status === 'sent') StatusIcon = Check;
  if (isOwn && message.status === 'read') StatusIcon = CheckCheck;
  if (isOwn && message.status === 'failed') StatusIcon = CircleAlert;

  return (
    <View style={[styles.row, { justifyContent: isOwn ? 'flex-end' : 'flex-start' }]}>
      <View style={[styles.bubble, { backgroundColor, borderBottomRightRadius: isOwn ? radius.xs : radius.lg, borderBottomLeftRadius: isOwn ? radius.lg : radius.xs }]}>
        {message.type === 'image' && message.imageUrl ? (
          <Image source={{ uri: message.imageUrl }} style={styles.image} resizeMode="cover" accessibilityLabel="Shared photo" />
        ) : null}
        {message.text ? <Text style={[styles.message, { color: foregroundColor }]}>{message.text}</Text> : null}
        {message.type === 'image' && !message.imageUrl ? <Text style={[styles.message, { color: foregroundColor }]}>Photo unavailable</Text> : null}
        <View style={styles.meta}>
          <Text style={[styles.time, { color: statusColor }]}>{formatChatTime(message.timestamp)}</Text>
          {StatusIcon ? <StatusIcon size={13} color={statusColor} strokeWidth={2.3} /> : null}
          {isOwn && message.status ? <Text style={[styles.status, { color: statusColor }]}>{message.status === 'failed' ? 'Failed' : message.status === 'sending' ? 'Sending' : message.status === 'read' ? 'Read' : 'Sent'}</Text> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { width: '100%', flexDirection: 'row', paddingHorizontal: spacing.lg, marginVertical: spacing.xs },
  bubble: { maxWidth: '84%', paddingHorizontal: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.sm, borderRadius: radius.lg },
  message: { fontSize: typography.body, lineHeight: 21, flexShrink: 1 },
  image: { width: 240, height: 190, borderRadius: radius.md, marginBottom: spacing.xs, maxWidth: '100%' },
  meta: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: spacing.xs, marginTop: spacing.xs },
  time: { fontSize: 10 },
  status: { fontSize: 10, fontWeight: fontWeight.medium },
});
