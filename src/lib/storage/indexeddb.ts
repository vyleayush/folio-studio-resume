const DB_NAME = 'foliostudio_db';
const STORE = 'workspace';
const KEY = 'v1';

function openDB(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) return Promise.resolve(null);
  return new Promise((resolve) => {
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

export async function loadResumeWorkspace<T>(): Promise<T | null> {
  const db = await openDB();
  if (!db) {
    try {
      const s = window.localStorage.getItem(`${DB_NAME}_${KEY}`);
      return s ? (JSON.parse(s) as T) : null;
    } catch {
      return null;
    }
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).get(KEY);
    req.onsuccess = () => resolve((req.result as T) ?? null);
    req.onerror = () => resolve(null);
  });
}

export async function saveResumeWorkspace<T>(data: T): Promise<void> {
  const db = await openDB();
  if (!db) {
    try {
      window.localStorage.setItem(`${DB_NAME}_${KEY}`, JSON.stringify(data));
    } catch {
      // ignore
    }
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(data, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}
