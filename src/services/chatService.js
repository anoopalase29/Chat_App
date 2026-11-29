import {
  collection,
  doc,
  getDocs,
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

  return snapshot.docs.map((chatSnapshot) => {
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
  }).sort((first, second) => getTime(second.lastMessageAt) - getTime(first.lastMessageAt));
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
