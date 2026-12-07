// Mã hóa tin nhắn nội bộ bằng Web Crypto, chạy hoàn toàn trên trình duyệt. Xem .docs/04-nhan-tin-noi-bo/ma-hoa.md
// Cặp khóa người dùng: RSA-OAEP 3072 (SHA-256). Khóa chung mỗi cuộc: AES-256-GCM. Mã chat -> khóa bọc: PBKDF2-SHA256.

const RSA = { name: 'RSA-OAEP', hash: 'SHA-256' } as const;
const PBKDF2_ITERATIONS = 600_000;
const KDF_PREFIX = 'pbkdf2-sha256:';
const IV_BYTES = 12;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

const buffer = (bytes: Uint8Array) => bytes as BufferSource;

export const toB64 = (data: ArrayBuffer | Uint8Array): string => {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
};

export const fromB64 = (value: string): Uint8Array => {
  const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
};

const randomBytes = (size: number) => crypto.getRandomValues(new Uint8Array(size));

const deriveWrapKey = async (code: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> => {
  const base = await crypto.subtle.importKey('raw', encoder.encode(code), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: buffer(salt), iterations, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['wrapKey', 'unwrapKey'],
  );
};

const iterationsOf = (kdf: string): number => {
  const value = Number(kdf.startsWith(KDF_PREFIX) ? kdf.slice(KDF_PREFIX.length) : NaN);
  if (!Number.isInteger(value) || value < 1000) throw new Error('Thuật toán dẫn xuất khóa không hợp lệ');
  return value;
};

export interface ChatKeyBundle {
  publicKey: string;
  wrappedPrivateKey: string;
  kdf: string;
  salt: string;
}

/** Đặt mã chat: tạo cặp khóa mới, bọc khóa riêng bằng mã chat. Không bao giờ trả mã chat hay khóa riêng ở dạng rõ. */
export const createKeyBundle = async (code: string): Promise<ChatKeyBundle> => {
  const pair = await crypto.subtle.generateKey(
    { ...RSA, modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]) },
    true,
    ['wrapKey', 'unwrapKey'],
  );
  const salt = randomBytes(16);
  const iv = randomBytes(IV_BYTES);
  const wrapKey = await deriveWrapKey(code, salt, PBKDF2_ITERATIONS);
  const wrapped = await crypto.subtle.wrapKey('pkcs8', pair.privateKey, wrapKey, { name: 'AES-GCM', iv: buffer(iv) });
  const packed = new Uint8Array(IV_BYTES + wrapped.byteLength);
  packed.set(iv, 0);
  packed.set(new Uint8Array(wrapped), IV_BYTES);
  return {
    publicKey: toB64(await crypto.subtle.exportKey('spki', pair.publicKey)),
    wrappedPrivateKey: toB64(packed),
    kdf: `${KDF_PREFIX}${PBKDF2_ITERATIONS}`,
    salt: toB64(salt),
  };
};

/** Mở khóa riêng bằng mã chat. Sai mã ném lỗi. Kết quả không xuất ra được (`extractable: false`). */
export const unlockPrivateKey = async (bundle: ChatKeyBundle, code: string): Promise<CryptoKey> => {
  const packed = fromB64(bundle.wrappedPrivateKey);
  const wrapKey = await deriveWrapKey(code, fromB64(bundle.salt), iterationsOf(bundle.kdf));
  return crypto.subtle.unwrapKey(
    'pkcs8',
    buffer(packed.slice(IV_BYTES)),
    wrapKey,
    { name: 'AES-GCM', iv: buffer(packed.slice(0, IV_BYTES)) },
    RSA,
    false,
    ['unwrapKey'],
  );
};

export interface NewConversationKeys {
  wrappedKeyForMe: string;
  wrappedKeyForPeer: string;
}

/** Khóa riêng một khóa chung cho từng khóa công khai; thứ tự kết quả theo thứ tự đầu vào. */
const wrapConversationKeyForAll = (convKey: CryptoKey, publicKeys: string[]): Promise<string[]> =>
  Promise.all(
    publicKeys.map(async (publicKey) => {
      const key = await crypto.subtle.importKey('spki', buffer(fromB64(publicKey)), RSA, false, ['wrapKey']);
      return toB64(await crypto.subtle.wrapKey('raw', convKey, key, { name: 'RSA-OAEP' }));
    }),
  );

/** Sinh khóa chung ngẫu nhiên rồi khóa riêng cho từng khóa công khai. */
const wrapNewConversationKey = async (publicKeys: string[]): Promise<string[]> =>
  wrapConversationKeyForAll(await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']), publicKeys);

/** Thêm người vào nhóm: mở khóa chung của nhóm (tạm thời cho phép xuất, chỉ dùng trong hàm này) rồi khóa lại cho từng người mới. */
export const shareGroupKey = async (
  wrappedConvKey: string,
  privateKey: CryptoKey,
  members: { id: string; publicKey: string }[],
): Promise<{ userId: string; wrappedKey: string }[]> => {
  const convKey = await crypto.subtle.unwrapKey('raw', buffer(fromB64(wrappedConvKey)), privateKey, { name: 'RSA-OAEP' }, { name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
  ]);
  const wrapped = await wrapConversationKeyForAll(
    convKey,
    members.map((m) => m.publicKey),
  );
  return members.map((m, i) => ({ userId: m.id, wrappedKey: wrapped[i] }));
};

/** Khóa chung của phòng khách: chỉ một hộp, của người tạo phòng. */
export const createRoomKeyForMe = async (myPublicKey: string): Promise<string> => (await wrapNewConversationKey([myPublicKey]))[0];

// ---- Phòng khách: khóa chung của phòng được khóa lại bằng bí mật nằm sau dấu # của link (máy chủ không có bí mật này) ----

/** Bí mật ngẫu nhiên 32 byte đặt sau dấu # của link mời. */
export const newLinkSecret = (): string => toB64(randomBytes(32)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const importLinkSecret = (secret: string): Promise<CryptoKey> =>
  crypto.subtle.importKey('raw', buffer(fromB64(secret)), 'AES-GCM', false, ['wrapKey', 'unwrapKey']);

/** Mở khóa chung của phòng (tạm thời cho phép xuất, chỉ dùng trong hàm này) rồi khóa lại bằng bí mật của link. */
export const wrapRoomKeyForLink = async (wrappedConvKey: string, privateKey: CryptoKey, secret: string): Promise<string> => {
  const roomKey = await crypto.subtle.unwrapKey('raw', buffer(fromB64(wrappedConvKey)), privateKey, { name: 'RSA-OAEP' }, { name: 'AES-GCM', length: 256 }, true, [
    'encrypt',
    'decrypt',
  ]);
  const iv = randomBytes(IV_BYTES);
  const wrapped = await crypto.subtle.wrapKey('raw', roomKey, await importLinkSecret(secret), { name: 'AES-GCM', iv: buffer(iv) });
  const packed = new Uint8Array(IV_BYTES + wrapped.byteLength);
  packed.set(iv, 0);
  packed.set(new Uint8Array(wrapped), IV_BYTES);
  return toB64(packed);
};

/** Khách mở khóa chung của phòng bằng bí mật trong link. Kết quả không xuất ra được. Sai bí mật ném lỗi. */
export const unwrapRoomKeyWithLink = async (wrapped: string, secret: string): Promise<CryptoKey> => {
  const packed = fromB64(wrapped);
  return crypto.subtle.unwrapKey(
    'raw',
    buffer(packed.slice(IV_BYTES)),
    await importLinkSecret(secret),
    { name: 'AES-GCM', iv: buffer(packed.slice(0, IV_BYTES)) },
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
};

/** Tạo khóa chung ngẫu nhiên cho cuộc trò chuyện rồi khóa riêng cho mình và cho người kia bằng khóa công khai của từng người. */
export const createConversationKeys = async (myPublicKey: string, peerPublicKey: string): Promise<NewConversationKeys> => {
  const [wrappedKeyForMe, wrappedKeyForPeer] = await wrapNewConversationKey([myPublicKey, peerPublicKey]);
  return { wrappedKeyForMe, wrappedKeyForPeer };
};

/** Khóa chung của nhóm: một hộp cho mình và một hộp cho từng thành viên. */
export const createGroupKeys = async (
  myPublicKey: string,
  members: { id: string; publicKey: string }[],
): Promise<{ wrappedKeyForMe: string; members: { userId: string; wrappedKey: string }[] }> => {
  const [wrappedKeyForMe, ...wrapped] = await wrapNewConversationKey([myPublicKey, ...members.map((m) => m.publicKey)]);
  return { wrappedKeyForMe, members: members.map((m, i) => ({ userId: m.id, wrappedKey: wrapped[i] })) };
};

/** Mở hộp khóa chung bằng khóa riêng của mình. Kết quả chỉ dùng để mã hóa/giải mã, không xuất ra được. */
export const unwrapConversationKey = (wrapped: string, privateKey: CryptoKey): Promise<CryptoKey> =>
  crypto.subtle.unwrapKey('raw', buffer(fromB64(wrapped)), privateKey, { name: 'RSA-OAEP' }, { name: 'AES-GCM', length: 256 }, false, [
    'encrypt',
    'decrypt',
  ]);

export interface MessageContext {
  conversationId: number;
  senderId: string;
  keyVersion: number;
}

// Dữ liệu xác thực kèm: tin không thể bị chuyển sang cuộc khác hoặc đổi người gửi mà không bị phát hiện
const aad = (ctx: MessageContext) => buffer(encoder.encode(`${ctx.conversationId}|${ctx.senderId}|${ctx.keyVersion}`));

export const encryptText = async (key: CryptoKey, text: string, ctx: MessageContext): Promise<{ nonce: string; ciphertext: string }> => {
  const iv = randomBytes(IV_BYTES);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: buffer(iv), additionalData: aad(ctx) }, key, buffer(encoder.encode(text)));
  return { nonce: toB64(iv), ciphertext: toB64(cipher) };
};

/** Trả null khi không giải được (sai khóa, bản mã hoặc ngữ cảnh bị sửa) */
export const decryptText = async (key: CryptoKey, nonce: string, ciphertext: string, ctx: MessageContext): Promise<string | null> => {
  try {
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: buffer(fromB64(nonce)), additionalData: aad(ctx) },
      key,
      buffer(fromB64(ciphertext)),
    );
    return decoder.decode(plain);
  } catch {
    return null;
  }
};

/** Mã hóa tệp bằng một khóa AES-GCM mới (chỉ dùng cho tệp này); khóa và iv đi trong nội dung tin đã mã hóa */
export const encryptFile = async (data: ArrayBuffer): Promise<{ blob: ArrayBuffer; key: string; iv: string }> => {
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
  const iv = randomBytes(IV_BYTES);
  const blob = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: buffer(iv) }, key, data);
  return { blob, key: toB64(await crypto.subtle.exportKey('raw', key)), iv: toB64(iv) };
};

/** Ném lỗi khi khóa sai hoặc bản mã bị sửa */
export const decryptFile = async (data: ArrayBuffer, key: string, iv: string): Promise<ArrayBuffer> => {
  const aesKey = await crypto.subtle.importKey('raw', buffer(fromB64(key)), 'AES-GCM', false, ['decrypt']);
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: buffer(fromB64(iv)) }, aesKey, data);
};
