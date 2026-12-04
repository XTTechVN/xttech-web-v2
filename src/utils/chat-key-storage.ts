// Lưu khóa riêng đã mở của tin nhắn nội bộ trên máy này (IndexedDB), dạng CryptoKey không xuất ra được.
// Gắn với tài khoản và khóa công khai; đăng xuất phải gọi clearUnlockedChatKey().

const DB_NAME = 'xt-chat';
const STORE = 'keys';
const RECORD_KEY = 'unlocked';

interface UnlockedRecord {
  userId: string;
  publicKey: string;
  privateKey: CryptoKey;
}

const open = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const run = async <T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
};

const available = () => typeof indexedDB !== 'undefined';

export const saveUnlockedChatKey = async (userId: string, publicKey: string, privateKey: CryptoKey): Promise<void> => {
  if (!available()) return;
  const record: UnlockedRecord = { userId, publicKey, privateKey };
  await run('readwrite', (store) => store.put(record, RECORD_KEY));
};

/** Khóa đã lưu của đúng tài khoản này; bản lưu của tài khoản khác bị xóa */
export const loadUnlockedChatKey = async (userId: string): Promise<{ publicKey: string; privateKey: CryptoKey } | null> => {
  if (!available()) return null;
  try {
    const record = await run<UnlockedRecord | undefined>('readonly', (store) => store.get(RECORD_KEY));
    if (!record) return null;
    if (record.userId !== userId) {
      await clearUnlockedChatKey();
      return null;
    }
    return { publicKey: record.publicKey, privateKey: record.privateKey };
  } catch {
    return null;
  }
};

export const clearUnlockedChatKey = async (): Promise<void> => {
  if (!available()) return;
  try {
    await run('readwrite', (store) => store.delete(RECORD_KEY));
  } catch {
    // IndexedDB không dùng được thì cũng không có gì để xóa
  }
};
