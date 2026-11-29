import { auth } from './firebase';

function getServerUrl() {
  const configuredUrl = process.env.EXPO_PUBLIC_CHAT_SERVER_URL?.trim();
  if (!configuredUrl) {
    throw new Error('The chat server is not configured. Set EXPO_PUBLIC_CHAT_SERVER_URL in your local .env file.');
  }
  return configuredUrl.replace(/\/$/, '');
}

async function getIdToken(expectedUid) {
  const currentUser = auth?.currentUser;
  if (!currentUser) throw new Error('Sign in to continue.');
  if (expectedUid && currentUser.uid !== expectedUid) throw new Error('Your session changed. Sign in again.');
  return currentUser.getIdToken();
}

async function apiRequest(path, { method = 'GET', body, uid } = {}) {
  const token = await getIdToken(uid);
  let response;
  try {
    response = await fetch(`${getServerUrl()}/api${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new Error('Could not reach the chat server. Check the server address and your network connection.');
  }

  if (response.status === 204) return null;
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'The chat server could not complete that request.');
  return payload;
}

function subscribeSocket(onAuthenticated, onEvent, onError) {
  let stopped = false;
  let connection = null;
  let reconnectTimer = null;
  let attempts = 0;
  let hasConnected = false;
  let hasReportedInitialError = false;

  const reconnect = () => {
    if (stopped || reconnectTimer) return;
    const delay = Math.min(1000 * (2 ** Math.min(attempts, 5)), 30_000);
    attempts += 1;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, delay);
  };

  const connect = async () => {
    if (stopped) return;
    try {
      const token = await getIdToken();
      if (stopped) return;
      const serverUrl = getServerUrl().replace(/^http/, 'ws');
      const nextConnection = new WebSocket(`${serverUrl}/ws`);
      connection = nextConnection;

      nextConnection.onopen = () => {
        nextConnection.send(JSON.stringify({ type: 'auth', token }));
      };
      nextConnection.onmessage = (event) => {
        let payload;
        try {
          payload = JSON.parse(event.data);
        } catch {
          if (!hasReportedInitialError) {
            hasReportedInitialError = true;
            onError(new Error('The chat server sent an invalid response.'));
          }
          return;
        }
        if (payload.type === 'auth_ok') {
          hasConnected = true;
          attempts = 0;
          onAuthenticated(nextConnection);
          return;
        }
        onEvent(payload);
      };
      nextConnection.onerror = () => {
        if (!hasConnected && !hasReportedInitialError) {
          hasReportedInitialError = true;
          onError(new Error('Could not connect to the chat server. Check its address and retry.'));
        }
      };
      nextConnection.onclose = (event) => {
        if (connection === nextConnection) connection = null;
        if (stopped) return;
        if (event.code === 4401) {
          if (!hasReportedInitialError) onError(new Error('Your server session expired. Sign in again.'));
          return;
        }
        if (!hasConnected && !hasReportedInitialError) {
          hasReportedInitialError = true;
          onError(new Error('The chat server connection closed before it was ready.'));
        }
        reconnect();
      };
    } catch (error) {
      if (!stopped) {
        if (!hasReportedInitialError) {
          hasReportedInitialError = true;
          onError(error);
        }
        reconnect();
      }
    }
  };

  connect();
  return () => {
    stopped = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    if (connection && connection.readyState < WebSocket.CLOSING) connection.close(1000, 'Screen closed');
  };
}

export async function getUserConversations(uid) {
  const result = await apiRequest('/chats', { uid });
  return Array.isArray(result.chats) ? result.chats : [];
}

export async function searchChatUsers(searchTerm, currentUserId) {
  const prefix = String(searchTerm || '').trim().toLowerCase();
  if (prefix.length < 2) return [];
  const result = await apiRequest(`/users?q=${encodeURIComponent(prefix)}`, { uid: currentUserId });
  return Array.isArray(result.users) ? result.users : [];
}

export function subscribeToUserConversations(uid, onConversations, onError) {
  const chats = new Map();
  const updatesBeforeInitialList = new Map();
  let hasInitialList = false;
  const sortAndEmit = () => {
    onConversations([...chats.values()].sort((first, second) => new Date(second.lastMessageAt || 0) - new Date(first.lastMessageAt || 0)));
  };

  return subscribeSocket(
    (socket) => socket.send(JSON.stringify({ type: 'subscribe_chats' })),
    (event) => {
      if (event.type === 'chat_list') {
        chats.clear();
        (event.chats || []).forEach((chat) => chats.set(chat.id, chat));
        updatesBeforeInitialList.forEach((chat) => chats.set(chat.id, chat));
        updatesBeforeInitialList.clear();
        hasInitialList = true;
        sortAndEmit();
      } else if (event.type === 'chat_update' && event.chat?.id) {
        if (!hasInitialList) updatesBeforeInitialList.set(event.chat.id, event.chat);
        chats.set(event.chat.id, event.chat);
        sortAndEmit();
      } else if (event.type === 'error' && !hasInitialList) {
        onError(new Error(event.error || 'Could not load chats.'));
      }
    },
    onError,
  );
}

export async function getConversationInfo(chatId, currentUserId) {
  const result = await apiRequest(`/chats/${encodeURIComponent(chatId)}`, { uid: currentUserId });
  return result.conversation;
}

export async function getOrCreateConversation(currentUser, otherUser) {
  if (!currentUser?.uid || !otherUser?.uid) throw new Error('Both people must have an account to start a conversation.');
  if (currentUser.uid === otherUser.uid) throw new Error('You can’t start a conversation with yourself.');
  const result = await apiRequest('/chats', {
    method: 'POST',
    body: { otherUserId: otherUser.uid },
    uid: currentUser.uid,
  });
  return result;
}

export function subscribeToMessages(chatId, onMessages, onError) {
  const messages = new Map();
  let hasHistory = false;
  const sortAndEmit = () => {
    const ordered = [...messages.values()].sort((first, second) => new Date(first.timestamp || 0) - new Date(second.timestamp || 0));
    onMessages(ordered);
  };

  return subscribeSocket(
    (socket) => socket.send(JSON.stringify({ type: 'subscribe_chat', chatId })),
    (event) => {
      if (event.type === 'chat_history' && event.chatId === chatId) {
        const arrivedWhileLoading = new Map(messages);
        messages.clear();
        (event.messages || []).forEach((message) => messages.set(message.id, message));
        arrivedWhileLoading.forEach((message, id) => {
          if (!messages.has(id)) messages.set(id, message);
        });
        hasHistory = true;
        sortAndEmit();
      } else if (event.type === 'message' && event.chatId === chatId && event.message?.id) {
        messages.set(event.message.id, event.message);
        sortAndEmit();
      } else if (event.type === 'message_updates' && event.chatId === chatId) {
        (event.messages || []).forEach((message) => messages.set(message.id, message));
        sortAndEmit();
      } else if (event.type === 'error' && !hasHistory) {
        onError(new Error(event.error || 'Could not load messages.'));
      }
    },
    onError,
  );
}

export async function sendMessage(chatId, senderId, text, { imagePath = null } = {}) {
  const result = await apiRequest(`/chats/${encodeURIComponent(chatId)}/messages`, {
    method: 'POST',
    body: { text, ...(imagePath ? { imagePath } : {}) },
    uid: senderId,
  });
  return result.message;
}

export async function markConversationRead(chatId, userId) {
  return apiRequest(`/chats/${encodeURIComponent(chatId)}/read`, { method: 'POST', uid: userId });
}

export async function setPresence(uid, activeChatId = null, appState = 'active') {
  return apiRequest('/presence', { method: 'PUT', body: { activeChatId, appState }, uid });
}

export async function clearPresence(uid) {
  return apiRequest('/presence', { method: 'DELETE', uid });
}

export async function registerDeviceToken(uid, deviceId, token, platform) {
  return apiRequest(`/devices/${encodeURIComponent(deviceId)}`, {
    method: 'PUT',
    body: { token, platform },
    uid,
  });
}

export async function unregisterDeviceToken(uid, deviceId) {
  return apiRequest(`/devices/${encodeURIComponent(deviceId)}`, { method: 'DELETE', uid });
}
