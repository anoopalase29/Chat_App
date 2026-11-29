import {
  collection,
  doc,
  getDocs,
  getDoc,
  limitToLast,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from './firebase';

function requireDatabase() {
  if (!db) throw new Error('Firebase Firestore is not configured. Add your Firebase values and enable Firestore.');
  return db;
}

export async function getUserConversations(uid) {
  if (!uid) throw new Error('Sign in to load your conversations.');
  const database = requireDatabase();
  const chatsQuery = query(
    collection(database, 'chats'),
    where('participants', 'array-contains', uid),
  );
  const snapshot = await getDocs(chatsQuery);

  return snapshot.docs.map((chatSnapshot) => mapConversation(chatSnapshot, uid))
    .sort((first, second) => getTime(second.lastMessageAt) - getTime(first.lastMessageAt));
}

function mapConversation(chatSnapshot, uid) {
  const data = chatSnapshot.data();
  const participants = Array.isArray(data.participants) ? data.participants : [];
  const otherUserId = participants.find((participantId) => participantId !== uid) || '';
  const otherUser = data.participantProfiles?.[otherUserId] || {};
  const lastMessage = data.lastMessage || null;
  const unreadCounts = data.unreadCounts || {};

  return {
    id: chatSnapshot.id,
    otherUserId,
    otherUser: {
      name: otherUser.name || 'Chat member',
      photoURL: otherUser.photoURL || null,
      online: Boolean(otherUser.online),
    },
    lastMessage,
    lastMessageAt: data.lastMessageAt || null,
    unreadCount: Number(unreadCounts[uid] || 0),
  };
}

export function subscribeToUserConversations(uid, onConversations, onError) {
  if (!uid) throw new Error('Sign in to load your conversations.');
  const database = requireDatabase();
  const chatsQuery = query(collection(database, 'chats'), where('participants', 'array-contains', uid));
  return onSnapshot(chatsQuery, (snapshot) => {
    const conversations = snapshot.docs.map((chatSnapshot) => mapConversation(chatSnapshot, uid))
      .sort((first, second) => getTime(second.lastMessageAt) - getTime(first.lastMessageAt));
    onConversations(conversations);
  }, onError);
}

export function subscribeToMessages(chatId, onMessages, onError) {
  if (!chatId) throw new Error('This conversation link is missing information.');
  const database = requireDatabase();
  const messagesQuery = query(
    collection(database, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'asc'),
    limitToLast(100),
  );
  return onSnapshot(messagesQuery, { includeMetadataChanges: true }, (snapshot) => {
    onMessages(snapshot.docs.map((messageSnapshot) => {
      const message = messageSnapshot.data({ serverTimestamps: 'estimate' });
      return {
        id: messageSnapshot.id,
        ...message,
        timestamp: message.createdAt,
        status: messageSnapshot.metadata.hasPendingWrites ? 'sending' : 'sent',
      };
    }));
  }, onError);
}

export async function sendMessage(chatId, senderId, rawText) {
  const text = typeof rawText === 'string' ? rawText.trim() : '';
  if (!text) throw new Error('Write a message before sending.');
  if (text.length > 4000) throw new Error('Messages can be up to 4,000 characters.');
  if (!chatId || !senderId) throw new Error('Sign in and open a conversation before sending.');

  const database = requireDatabase();
  const chatRef = doc(database, 'chats', chatId);
  const messageRef = doc(collection(database, 'chats', chatId, 'messages'));
  return runTransaction(database, async (transaction) => {
    const chatSnapshot = await transaction.get(chatRef);
    if (!chatSnapshot.exists()) throw new Error('This conversation no longer exists.');
    const chat = chatSnapshot.data();
    if (!Array.isArray(chat.participants) || !chat.participants.includes(senderId)) {
      throw new Error('You are not a participant in this conversation.');
    }
    const recipientId = chat.participants.find((participantId) => participantId !== senderId);
    if (!recipientId) throw new Error('This conversation has no other participant.');
    const unreadCounts = { ...(chat.unreadCounts || {}) };
    unreadCounts[senderId] = 0;
    unreadCounts[recipientId] = (Number(unreadCounts[recipientId]) || 0) + 1;

    transaction.set(messageRef, {
      senderId,
      text,
      createdAt: serverTimestamp(),
      readBy: [senderId],
    });
    transaction.update(chatRef, {
      lastMessage: { text, senderId, messageId: messageRef.id },
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      unreadCounts,
    });
    return { id: messageRef.id };
  });
}

export async function markMessagesRead(chatId, userId, messages) {
  if (!chatId || !userId || !Array.isArray(messages)) return;
  const unreadMessages = messages.filter((message) => (
    message.senderId !== userId
    && (!Array.isArray(message.readBy) || !message.readBy.includes(userId))
  ));
  if (!unreadMessages.length) return;

  const database = requireDatabase();
  const messageRefs = unreadMessages.map((message) => doc(database, 'chats', chatId, 'messages', message.id));
  return runTransaction(database, async (transaction) => {
    const snapshots = await Promise.all(messageRefs.map((messageRef) => transaction.get(messageRef)));
    let updatedCount = 0;
    snapshots.forEach((snapshot, index) => {
      if (!snapshot.exists()) return;
      const data = snapshot.data();
      const readBy = Array.isArray(data.readBy) ? data.readBy : [];
      if (data.senderId === userId || readBy.includes(userId)) return;
      transaction.update(messageRefs[index], { readBy: [...readBy, userId] });
      updatedCount += 1;
    });
    return updatedCount;
  });
}

export async function markConversationRead(chatId, userId) {
  if (!chatId || !userId) return;
  const database = requireDatabase();
  const chatRef = doc(database, 'chats', chatId);
  await runTransaction(database, async (transaction) => {
    const chatSnapshot = await transaction.get(chatRef);
    if (!chatSnapshot.exists()) return;
    const chat = chatSnapshot.data();
    if (!Array.isArray(chat.participants) || !chat.participants.includes(userId)) return;
    if (!Number(chat.unreadCounts?.[userId])) return;
    transaction.update(chatRef, {
      unreadCounts: { ...chat.unreadCounts, [userId]: 0 },
      updatedAt: serverTimestamp(),
    });
  });
}

export async function getConversationInfo(chatId, currentUserId) {
  if (!chatId || !currentUserId) throw new Error('This conversation link is missing information. Go back and open the chat again.');
  const database = requireDatabase();
  const snapshot = await getDoc(doc(database, 'chats', chatId));
  if (!snapshot.exists()) throw new Error('This conversation no longer exists. Return to your chats and try again.');

  const data = snapshot.data();
  const participants = Array.isArray(data.participants) ? data.participants : [];
  if (!participants.includes(currentUserId)) throw new Error('You are not a participant in this conversation.');
  const otherUserId = participants.find((participantId) => participantId !== currentUserId);
  const otherUser = data.participantProfiles?.[otherUserId] || {};
  return {
    id: snapshot.id,
    otherUserId,
    otherUser: {
      name: otherUser.name || 'Chat member',
      photoURL: otherUser.photoURL || null,
      online: Boolean(otherUser.online),
    },
    lastMessage: data.lastMessage || null,
  };
}

export async function getOrCreateConversation(currentUser, otherUser) {
  if (!currentUser?.uid || !otherUser?.uid) throw new Error('Both people must have an account to start a conversation.');
  if (currentUser.uid === otherUser.uid) throw new Error('You can’t start a conversation with yourself.');

  const database = requireDatabase();
  const participants = [currentUser.uid, otherUser.uid].sort();
  const [pairOwnerId, otherParticipantId] = participants;
  const pairRef = doc(database, 'users', pairOwnerId, 'chatPairs', otherParticipantId);
  const proposedChatRef = doc(collection(database, 'chats'));
  const participantProfiles = {
    [currentUser.uid]: { name: currentUser.name, photoURL: currentUser.photoURL || null },
    [otherUser.uid]: { name: otherUser.name, photoURL: otherUser.photoURL || null },
  };

  return runTransaction(database, async (transaction) => {
    const pairSnapshot = await transaction.get(pairRef);
    if (pairSnapshot.exists()) {
      const existingChatId = pairSnapshot.data().chatId;
      if (typeof existingChatId !== 'string' || !existingChatId) {
        throw new Error('This conversation could not be opened. Contact support if the issue continues.');
      }
      return { chatId: existingChatId, created: false };
    }

    const timestamp = serverTimestamp();
    transaction.set(proposedChatRef, {
      participants,
      participantProfiles,
      unreadCounts: { [currentUser.uid]: 0, [otherUser.uid]: 0 },
      lastMessage: null,
      lastMessageAt: timestamp,
      createdBy: currentUser.uid,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    transaction.set(pairRef, {
      chatId: proposedChatRef.id,
      createdAt: timestamp,
    });
    return { chatId: proposedChatRef.id, created: true };
  });
}

function getTime(value) {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value.toDate === 'function') return value.toDate().getTime();
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}
