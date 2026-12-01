// Small settings kept on the device (language, system). The sign-in session uses the same store.
import 'expo-sqlite/localStorage/install';

export function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}
export function write(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* kept for this launch only */ }
}
