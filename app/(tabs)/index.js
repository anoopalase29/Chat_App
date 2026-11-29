import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowUpRight, MessageCircle, Search } from 'lucide-react-native';
import { Avatar, Button, EmptyState, LoadingView, Screen } from '../../src/components';
import { useAuth } from '../../src/context/AuthContext';
import { getUserConversations, subscribeToUserConversations } from '../../src/services/chatService';
import { useTheme } from '../../src/theme';
import { fontWeight, radius, shadows, spacing, typography } from '../../src/theme/tokens';
import { formatChatTime, getMessagePreview } from '../../src/utils/chatFormatting';

function ConversationRow({ item, currentUserId }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open chat with ${item.otherUser.name}`}
      onPress={() => router.push({ pathname: '/chat/[chatId]', params: { chatId: item.id } })}
      style={({ pressed }) => [styles.row, { backgroundColor: colors.surface, opacity: pressed ? 0.78 : 1 }]}
    >
      <Avatar name={item.otherUser.name} uri={item.otherUser.photoURL} size={54} online={item.otherUser.online} />
      <View style={styles.rowContent}>
        <View style={styles.rowTop}>
          <Text numberOfLines={1} style={[styles.name, { color: colors.text }]}>{item.otherUser.name}</Text>
          <Text style={[styles.time, { color: colors.textSecondary }]}>{formatChatTime(item.lastMessageAt)}</Text>
        </View>
        <View style={styles.rowBottom}>
          <Text numberOfLines={1} style={[styles.preview, { color: item.unreadCount ? colors.text : colors.textSecondary }]}>
            {getMessagePreview(item.lastMessage, currentUserId)}
          </Text>
          {item.unreadCount > 0 ? <View style={[styles.unreadBadge, { backgroundColor: colors.primary }]}><Text style={styles.unreadText}>{item.unreadCount > 99 ? '99+' : item.unreadCount}</Text></View> : null}
        </View>
      </View>
    </Pressable>
  );
}

export default function ChatsScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setError('');
    let unsubscribe;
    try {
      unsubscribe = subscribeToUserConversations(user.uid, (results) => {
        if (!active) return;
        setConversations(results);
        setError('');
        setLoading(false);
        setRefreshing(false);
      }, (loadError) => {
        if (!active) return;
        setError(loadError?.message || 'Could not load your conversations. Check your connection and retry.');
        setLoading(false);
        setRefreshing(false);
      });
    } catch (loadError) {
      setError(loadError?.message || 'Could not load your conversations.');
      setLoading(false);
    }
    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [user.uid, retryCount]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const results = await getUserConversations(user.uid);
      setConversations(results);
      setError('');
    } catch (loadError) {
      setError(loadError?.message || 'Could not refresh your conversations.');
    } finally {
      setRefreshing(false);
    }
  }, [user.uid]);

  const listHeader = (
    <View>
      <View style={styles.header}>
        <View>
          <Text style={[styles.eyebrow, { color: colors.primary }]}>CHAT APP</Text>
          <Text style={[styles.title, { color: colors.text }]}>Messages</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Your people, all together.</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Open your profile" onPress={() => router.push('/(tabs)/profile')}>
          <Avatar name={user.name} uri={user.photoURL} size={48} />
        </Pressable>
      </View>

      <Pressable accessibilityRole="button" onPress={() => router.push('/(tabs)/search')} style={[styles.search, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Search size={18} color={colors.textSecondary} />
        <Text style={[styles.searchLabel, { color: colors.textSecondary }]}>Search conversations or people</Text>
      </Pressable>

      <View style={styles.sectionHeading}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent chats</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Start a new conversation" onPress={() => router.push('/(tabs)/search')} style={[styles.newChat, { backgroundColor: colors.input }]}>
          <MessageCircle size={17} color={colors.primary} /><ArrowUpRight size={14} color={colors.primary} />
        </Pressable>
      </View>
      {error ? (
        <View style={[styles.errorCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text accessibilityRole="alert" style={[styles.errorText, { color: colors.error }]}>{error}</Text>
          <Button title="Retry" variant="secondary" onPress={() => setRetryCount((count) => count + 1)} style={styles.retryButton} />
        </View>
      ) : null}
    </View>
  );

  if (loading) return <LoadingView label="Loading conversations…" />;

  return (
    <Screen safe={false}>
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ConversationRow item={item} currentUserId={user.uid} />}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={error ? null : <EmptyState title="No chats yet" description="Find someone you know and send the first hello." action={<Button title="Start a conversation" onPress={() => router.push('/(tabs)/search')} />} />}
        ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: colors.border }]} />}
        contentContainerStyle={[styles.listContent, conversations.length === 0 && styles.emptyList]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />}
        showsVerticalScrollIndicator={false}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  listContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.xxxl },
  emptyList: { flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.xl },
  eyebrow: { fontSize: typography.caption, fontWeight: fontWeight.bold, letterSpacing: 1.4, marginBottom: spacing.xs },
  title: { fontSize: typography.display, fontWeight: fontWeight.heavy, letterSpacing: -1 },
  subtitle: { fontSize: typography.body, marginTop: spacing.xs },
  search: { height: 52, borderRadius: radius.md, borderWidth: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.lg, ...shadows.card },
  searchLabel: { fontSize: typography.footnote },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.xxl, marginBottom: spacing.md },
  sectionTitle: { fontSize: typography.titleSmall, fontWeight: fontWeight.bold },
  newChat: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row' },
  row: { minHeight: 80, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.md, borderRadius: radius.md },
  rowContent: { flex: 1, minWidth: 0 },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  rowBottom: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  name: { flex: 1, fontSize: typography.bodyLarge, fontWeight: fontWeight.semibold },
  time: { fontSize: typography.caption },
  preview: { flex: 1, fontSize: typography.footnote },
  unreadBadge: { minWidth: 21, height: 21, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  unreadText: { color: '#FFFFFF', fontSize: 10, fontWeight: fontWeight.bold },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: 70 },
  errorCard: { borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  errorText: { fontSize: typography.footnote, lineHeight: 20 },
  retryButton: { minHeight: 42, alignSelf: 'flex-start', marginTop: spacing.md, paddingHorizontal: spacing.lg },
});
