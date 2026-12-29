// Giới hạn họ tên, email của người dùng phần mềm; phải khớp backend
export const ACCOUNT_LIMITS = {
  fullNameMin: 2,
  fullNameMax: 50,
  emailMax: 50,
} as const;

/** Đuôi tên miền dành riêng, backend không nhận. */
export const RESERVED_EMAIL_TLDS: readonly string[] = ['arpa', 'invalid', 'local', 'localhost', 'onion', 'test'];
