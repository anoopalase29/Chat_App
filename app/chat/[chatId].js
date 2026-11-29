import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Avatar, Button, LoadingView, Screen } from '../../src/components';
import { MessageBubble, MessageComposer } from '../../src/components/chat';
import { useAuth } from '../../src/context/AuthContext';
import { getConversationInfo, markConversationRead, markMessagesRead, sendMessage, subscribeToMessages } from '../../src/services/chatService';
import { getStoredJSON, removeStoredValue, setStoredJSON } from '../../src/services/storageService';
import { useTheme } from '../../src/theme';
import { fontWeight, radius, spacing, typography } from '../../src/theme/tokens';

function ChatHeader({ conversation }) {
  const { colors } = useTheme();
  const partner = conversation?.otherUser;
  return (
    <View style={[styles.header, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back to chats" onPress={() => router.back()} style={styles.backButton}>
        <ArrowLeft size={22} color={colors.text} />
      </Pressable>
      {partner ? <Avatar name={partner.name} uri={partner.photoURL} size={42} online={partner.online} /> : <View style={[styles.avatarPlaceholder, { backgroundColor: colors.input }]} />}
      <View style={styles.headerInfo}>
        <Text numberOfLines={1} style={[styles.partnerName, { color: colors.text }]}>{partner?.name || 'Conversation'}</Text>
        <Text style={[styles.partnerStatus, { color: colors.textSecondary }]}>{partner?.online ? 'Online' : 'Direct conversation'}</Text>
      </View>
    </View>
  );
}

function EmptyMessages() {
  const { colors } = useTheme();
  return (
    <View style={styles.emptyWrap}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.input }]}><Text style={{ fontSize: 25 }}>✦</Text></View>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>A little hello goes a long way</Text>
      <Text style={[styles.emptyDescription, { color: colors.textSecondary }]}>
        Send the first message to start this conversation.
      </Text>
    </View>
  );
}

export default function ChatScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const params = useLocalSearchParams();
  const chatId = Array.isArray(params.chatId) ? params.chatId[0] : params.chatId;
  const draftKey = useMemo(() => `chat-app:draft:${user.uid}:${chatId || 'missing-chat'}`, [user.uid, chatId]);
  const listRef = useRef(null);
  const [conversation, setConversation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chatError, setChatError] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [draft, setDraft] = useState('');
  const [draftReady, setDraftReady] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftError, setDraftError] = useState('');
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(true);
  const [messagesError, setMessagesError] = useState('');
  const [messageRetryCount, setMessageRetryCount] = useState(0);
  const [sending, setSending] = useState(false);
  const screenFocusedRef = useRef(false);
  const messagesRef = useRef([]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useFocusEffect(useCallback(() => {
    let active = true;
    screenFocusedRef.current = true;
    Promise.all([
      markConversationRead(chatId, user.uid),
      markMessagesRead(chatId, user.uid, messagesRef.current),
    ]).catch((error) => {
      if (active) setMessagesError(error?.message || 'Read status could not be updated.');
    });
    return () => {
      active = false;
      screenFocusedRef.current = false;
    };
  }, [chatId, user.uid]));

  const loadConversation = useCallback(async (isActive) => {
    setLoading(true);
    setChatError('');
    try {
      const result = await getConversationInfo(chatId, user.uid);
      if (isActive()) setConversation(result);
    } catch (error) {
      if (isActive()) setChatError(error?.message || 'Could not open this conversation.');
    } finally {
      if (isActive()) setLoading(false);
    }
  }, [chatId, user.uid]);

  useEffect(() => {
    let active = true;
    loadConversation(() => active);
    return () => { active = false; };
  }, [loadConversation, retryCount]);

  useEffect(() => {
    let active = true;
    setMessagesLoading(true);
    setMessagesError('');
    let unsubscribe;
    try {
      unsubscribe = subscribeToMessages(chatId, (items) => {
        if (!active) return;
        setMessages(items);
        setMessagesLoading(false);
        if (screenFocusedRef.current) {
          Promise.all([
            markConversationRead(chatId, user.uid),
            markMessagesRead(chatId, user.uid, items),
          ]).catch((error) => {
            if (active) setMessagesError(error?.message || 'Messages loaded, but read status could not be updated.');
          });
        }
      }, (error) => {
        if (active) {
          setMessagesError(error?.message || 'Could not load messages. Check your connection and retry.');
          setMessagesLoading(false);
        }
      });
    } catch (error) {
      setMessagesError(error?.message || 'Could not load messages.');
      setMessagesLoading(false);
    }
    return () => {
      active = false;
      if (unsubscribe) unsubscribe();
    };
  }, [chatId, messageRetryCount, user.uid]);

  useEffect(() => {
    let active = true;
    setDraftReady(false);
    getStoredJSON(draftKey, { text: '' }).then((stored) => {
      if (active) setDraft(typeof stored?.text === 'string' ? stored.text : '');
    }).catch(() => {
      if (active) setDraftError('Could not load the saved draft from this device.');
    }).finally(() => {
      if (active) setDraftReady(true);
    });
    return () => { active = false; };
  }, [draftKey]);

  useEffect(() => {
    if (!draftReady) return undefined;
    setDraftError('');
    setSavingDraft(Boolean(draft.trim()));
    const timer = setTimeout(async () => {
      try {
        if (draft.trim()) await setStoredJSON(draftKey, { text: draft, updatedAt: new Date().toISOString() });
        else await removeStoredValue(draftKey);
      } catch {
        setDraftError('Draft could not be saved on this device. Keep the app open until it saves.');
      } finally {
        setSavingDraft(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [draft, draftKey, draftReady]);

  const handleSend = async () => {
    const messageText = draft.trim();
    if (!messageText || sending || !conversation) return;
    setSending(true);
    setDraftError('');
    try {
      await sendMessage(chatId, user.uid, messageText);
      setDraft('');
      try {
        await removeStoredValue(draftKey);
      } catch {
        setDraftError('Message sent, but the saved draft could not be cleared yet.');
      }
    } catch (error) {
      setDraftError(error?.message || 'Message could not be sent. Your draft is still here; try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={0}>
        <ChatHeader conversation={conversation} />

        {loading ? (
          <LoadingView label="Opening conversation…" />
        ) : chatError ? (
          <View style={styles.errorWrap}>
            <Text accessibilityRole="alert" style={[styles.errorText, { color: colors.error }]}>{chatError}</Text>
            <Button title="Retry" variant="secondary" onPress={() => setRetryCount((count) => count + 1)} style={styles.retryButton} />
          </View>
        ) : messagesLoading ? (
          <LoadingView label="Loading messages…" />
        ) : messagesError ? (
          <View style={styles.errorWrap}>
            <Text accessibilityRole="alert" style={[styles.errorText, { color: colors.error }]}>{messagesError}</Text>
            <Button title="Retry messages" variant="secondary" onPress={() => setMessageRetryCount((count) => count + 1)} style={styles.retryButton} />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => {
              const isOwn = item.senderId === user.uid;
              const isRead = isOwn && item.readBy?.includes(conversation?.otherUserId);
              const displayedMessage = isRead && item.status === 'sent' ? { ...item, status: 'read' } : item;
              return <MessageBubble message={displayedMessage} isOwn={isOwn} />;
            }}
            ListEmptyComponent={<EmptyMessages />}
            contentContainerStyle={styles.messageList}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          />
        )}

        <MessageComposer
          value={draft}
          onChangeText={setDraft}
          onSend={handleSend}
          enabled={Boolean(conversation) && !loading && !chatError}
          savingDraft={savingDraft || !draftReady}
          sending={sending}
          draftError={draftError}
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { minHeight: 70, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  backButton: { width: 38, height: 42, alignItems: 'center', justifyContent: 'center' },
  avatarPlaceholder: { width: 42, height: 42, borderRadius: 21 },
  headerInfo: { flex: 1, minWidth: 0 },
  partnerName: { fontSize: typography.bodyLarge, fontWeight: fontWeight.bold },
  partnerStatus: { fontSize: typography.caption, marginTop: 3 },
  messageList: { flexGrow: 1, justifyContent: 'flex-end', paddingVertical: spacing.lg },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xxl, paddingVertical: spacing.xxxl },
  emptyIcon: { width: 62, height: 62, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  emptyTitle: { fontSize: typography.titleSmall, fontWeight: fontWeight.bold, textAlign: 'center' },
  emptyDescription: { fontSize: typography.footnote, lineHeight: 20, textAlign: 'center', marginTop: spacing.sm, maxWidth: 300 },
  errorWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  errorText: { textAlign: 'center', lineHeight: 21, marginBottom: spacing.lg },
  retryButton: { minWidth: 120 },
});
