import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

export async function readJSON<T>(key: string, fallback: T): Promise<T> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(`Dados locais corrompidos: ${key}. Recupere um backup antes de salvar novos registros.`);
  }
}

export async function writeJSON<T>(key: string, value: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export const USERS_KEY = '@confeitaria:users';

/** Chave de uma coleção de dados pertencente a um usuário. */
export function collectionKey(userId: string, name: string): string {
  return `@confeitaria:${userId}:${name}`;
}

const SESSION_KEY = 'confeitaria_session_user_id';

/**
 * Sessão persistida: expo-secure-store no aparelho (criptografado)
 * e AsyncStorage apenas na web, onde o SecureStore não existe.
 */
export const sessionStore = {
  async get(): Promise<string | null> {
    if (Platform.OS === 'web') return AsyncStorage.getItem(SESSION_KEY);
    return SecureStore.getItemAsync(SESSION_KEY);
  },
  async set(userId: string): Promise<void> {
    if (Platform.OS === 'web') return AsyncStorage.setItem(SESSION_KEY, userId);
    return SecureStore.setItemAsync(SESSION_KEY, userId);
  },
  async clear(): Promise<void> {
    if (Platform.OS === 'web') return AsyncStorage.removeItem(SESSION_KEY);
    return SecureStore.deleteItemAsync(SESSION_KEY);
  },
};
