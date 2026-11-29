import { deleteObject, ref, uploadString } from 'firebase/storage';
import { storage } from './firebase';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export async function uploadChatImage(uid, chatId, asset) {
  if (!storage) throw new Error('Firebase Storage is not configured. Add your Firebase values and enable Storage.');
  if (!uid || !chatId || !asset?.uri || !asset?.base64) throw new Error('The selected image could not be prepared. Choose it again and retry.');
  const mimeType = String(asset.mimeType || 'image/jpeg').toLowerCase().replace('image/jpg', 'image/jpeg');
  if (!ALLOWED_IMAGE_TYPES.has(mimeType)) throw new Error('Choose a JPEG, PNG, or WebP image.');
  if ((asset.fileSize && asset.fileSize > MAX_IMAGE_BYTES) || asset.base64.length * 0.75 > MAX_IMAGE_BYTES) {
    throw new Error('Choose an image smaller than 5 MB.');
  }

  const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extension}`;
  const imagePath = `users/${uid}/chats/${chatId}/${fileName}`;
  await uploadString(ref(storage, imagePath), asset.base64, 'base64', { contentType: mimeType });
  return imagePath;
}

export async function removeChatImage(imagePath) {
  if (!storage || !imagePath) return;
  await deleteObject(ref(storage, imagePath));
}

