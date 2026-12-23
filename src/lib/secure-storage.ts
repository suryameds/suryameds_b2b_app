import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Storage for the login session.
 * - Android/iOS: the device keychain/keystore via expo-secure-store. Some iOS versions reject values
 *   over ~2 KB and a Supabase session is larger, so values are split into chunks.
 * - Web: localStorage (expo-secure-store has no web support).
 * Never store anything here but the user's own session.
 */
const CHUNK = 1800;
const safeKey = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');

async function getNative(key: string): Promise<string | null> {
  const k = safeKey(key);
  const count = await SecureStore.getItemAsync(`${k}.n`);
  if (count == null) return null;
  const parts: string[] = [];
  for (let i = 0; i < Number(count); i++) {
    const part = await SecureStore.getItemAsync(`${k}.${i}`);
    if (part == null) return null; // incomplete write: treat as signed out
    parts.push(part);
  }
  return parts.join('');
}

async function removeNative(key: string) {
  const k = safeKey(key);
  const count = Number((await SecureStore.getItemAsync(`${k}.n`)) ?? 0);
  await SecureStore.deleteItemAsync(`${k}.n`);
  for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(`${k}.${i}`);
}

async function setNative(key: string, value: string) {
  const k = safeKey(key);
  await removeNative(key);
  const chunks = value.match(new RegExp(`[\\s\\S]{1,${CHUNK}}`, 'g')) ?? [''];
  for (let i = 0; i < chunks.length; i++) await SecureStore.setItemAsync(`${k}.${i}`, chunks[i]);
  // The count goes last, so a half-finished write is never read as a valid session.
  await SecureStore.setItemAsync(`${k}.n`, String(chunks.length));
}

const web = {
  getItem: async (key: string) => (typeof localStorage === 'undefined' ? null : localStorage.getItem(key)),
  setItem: async (key: string, value: string) => {
    if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
  },
  removeItem: async (key: string) => {
    if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
  },
};

export const sessionStorage =
  Platform.OS === 'web' ? web : { getItem: getNative, setItem: setNative, removeItem: removeNative };
