export const usersKey = 'vozpropia-usuarios-demo-v1';
export const settingsKey = 'vozpropia-ajustes-v1';

export function readStorage(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

export function writeStorage(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}
