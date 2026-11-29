import { updateProfile } from 'firebase/auth';
import { collection, doc, endAt, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, startAt } from 'firebase/firestore';
import { getDownloadURL, ref, uploadString } from 'firebase/storage';
import { auth, db, firebaseApp, storage } from './firebase';

const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function requireUserServices() {
  if (!firebaseApp || !db || !storage) {
    throw new Error('Firebase is not configured. Add the values from .env.example and enable Firestore and Storage.');
  }
}

function getProfileRef(uid) {
  if (!uid) throw new Error('A signed-in user is required to access this profile.');
  return doc(db, 'users', uid);
}

export async function createUserProfile(user) {
  requireUserServices();
  const profileRef = getProfileRef(user.uid);
  await setDoc(profileRef, {
    uid: user.uid,
    name: user.name,
    nameLower: user.name.trim().toLowerCase(),
    email: user.email,
    emailLower: user.email.trim().toLowerCase(),
    photoURL: user.photoURL || null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function ensureUserProfile(user) {
  requireUserServices();
  const profileRef = getProfileRef(user.uid);
  const snapshot = await getDoc(profileRef);
  if (!snapshot.exists()) {
    await createUserProfile(user);
    return;
  }

  const current = snapshot.data();
  const name = current.name || user.name;
  const email = current.email || user.email;
  const needsSearchFields = !current.nameLower || !current.emailLower;
  if (!needsSearchFields && current.uid === user.uid) return;

  await setDoc(profileRef, {
    uid: user.uid,
    name,
    nameLower: name.trim().toLowerCase(),
    email,
    emailLower: email.trim().toLowerCase(),
    photoURL: current.photoURL || user.photoURL || null,
    createdAt: current.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  }, { merge: true });
}

export async function getUserProfile(uid) {
  requireUserServices();
  const snapshot = await getDoc(getProfileRef(uid));
  return snapshot.exists() ? { ...snapshot.data(), uid: snapshot.id } : null;
}

async function uploadProfileImage(uid, asset) {
  if (!asset?.uri) throw new Error('Choose a photo before saving your profile.');
  if (asset.fileSize && asset.fileSize > MAX_PROFILE_IMAGE_BYTES) {
    throw new Error('Choose a photo smaller than 5 MB.');
  }

  if (!ALLOWED_IMAGE_TYPES.has(asset.mimeType || 'image/jpeg') && asset.type !== 'image') {
    throw new Error('Choose an image file to continue.');
  }
  if (!asset.base64) throw new Error('The selected photo could not be prepared. Choose it again and retry.');
  if (asset.base64.length * 0.75 > MAX_PROFILE_IMAGE_BYTES) {
    throw new Error('Choose a photo smaller than 5 MB.');
  }

  const imageRef = ref(storage, `users/${uid}/profile/avatar.jpg`);
  await uploadString(imageRef, asset.base64, 'base64', { contentType: 'image/jpeg' });
  return getDownloadURL(imageRef);
}

export async function saveUserProfile(uid, { name, photoAsset = null }) {
  requireUserServices();
  const currentUser = auth?.currentUser;
  if (!currentUser || currentUser.uid !== uid) throw new Error('Sign in again to update this profile.');

  const cleanName = name.trim();
  if (!cleanName) throw new Error('Your name can’t be blank.');
  if (cleanName.length > 80) throw new Error('Keep your name under 80 characters.');

  const profileRef = getProfileRef(uid);
  const existingSnapshot = await getDoc(profileRef);
  const existingProfile = existingSnapshot.exists() ? existingSnapshot.data() : {};
  const photoURL = photoAsset ? await uploadProfileImage(uid, photoAsset) : existingProfile.photoURL || currentUser.photoURL || null;

  await updateProfile(currentUser, { displayName: cleanName, photoURL });
  const updatedAt = serverTimestamp();
  await setDoc(profileRef, {
    uid,
    name: cleanName,
    nameLower: cleanName.toLowerCase(),
    email: currentUser.email || existingProfile.email || '',
    emailLower: (currentUser.email || existingProfile.email || '').toLowerCase(),
    photoURL,
    createdAt: existingProfile.createdAt || updatedAt,
    updatedAt,
  }, { merge: true });

  return {
    ...existingProfile,
    uid,
    name: cleanName,
    nameLower: cleanName.toLowerCase(),
    email: currentUser.email || existingProfile.email || '',
    emailLower: (currentUser.email || existingProfile.email || '').toLowerCase(),
    photoURL,
  };
}

export async function searchUsers(searchTerm, currentUserId) {
  requireUserServices();
  const prefix = String(searchTerm || '').trim().toLowerCase();
  if (prefix.length < 2) return [];

  const users = collection(db, 'users');
  const makePrefixQuery = (field) => query(
    users,
    orderBy(field),
    startAt(prefix),
    endAt(`${prefix}\uf8ff`),
    limit(20),
  );
  const [nameSnapshot, emailSnapshot] = await Promise.all([
    getDocs(makePrefixQuery('nameLower')),
    getDocs(makePrefixQuery('emailLower')),
  ]);

  const matches = new Map();
  [...nameSnapshot.docs, ...emailSnapshot.docs].forEach((snapshot) => {
    if (snapshot.id === currentUserId) return;
    const data = snapshot.data();
    matches.set(snapshot.id, {
      uid: snapshot.id,
      name: data.name || 'Chat App member',
      email: data.email || '',
      photoURL: data.photoURL || null,
    });
  });

  return [...matches.values()].sort((first, second) => first.name.localeCompare(second.name)).slice(0, 20);
}
