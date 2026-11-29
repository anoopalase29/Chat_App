import { collection, getDocs, query, where } from 'firebase/firestore';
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

function getTime(value) {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (typeof value.toDate === 'function') return value.toDate().getTime();
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}
