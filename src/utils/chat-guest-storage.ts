// Máy của khách giữ phiên và khóa chung của phòng (CryptoKey không xuất ra được) trong IndexedDB, theo mã mời.
// Nhờ vậy lần sau mở lại link không cần nhập lại OTP và bí mật sau dấu #.
import type { GuestRoomInfo } from '@/types';

const DB_NAME = 'xt-chat-guest';
const STORE = 'rooms';

export interface GuestRecord {
  sessionToken: string;
  roomKey: CryptoKey;
  info: GuestRoomInfo;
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

export const saveGuestRecord = async (code: string, record: GuestRecord): Promise<void> => {
  await run('readwrite', (store) => store.put(record, code));
};

export const loadGuestRecord = async (code: string): Promise<GuestRecord | null> => {
  try {
    return (await run<GuestRecord | undefined>('readonly', (store) => store.get(code))) ?? null;
  } catch {
    return null;
  }
};

export const clearGuestRecord = async (code: string): Promise<void> => {
  try {
    await run('readwrite', (store) => store.delete(code));
  } catch {
    // không có gì để xóa
  }
};
