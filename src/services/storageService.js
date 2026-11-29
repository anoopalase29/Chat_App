import AsyncStorage from '@react-native-async-storage/async-storage';

export async function getStoredJSON(key, fallback = null) {
  try {
    const serialized = await AsyncStorage.getItem(key);
    if (serialized === null) return fallback;
    return JSON.parse(serialized);
  } catch {
    return fallback;
  }
}

export async function setStoredJSON(key, value) {
  const serialized = JSON.stringify(value);
  if (serialized === undefined) throw new Error('This value cannot be stored as JSON.');
  await AsyncStorage.setItem(key, serialized);
}

export async function removeStoredValue(key) {
  await AsyncStorage.removeItem(key);
}
