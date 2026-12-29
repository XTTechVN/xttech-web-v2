import { ACCOUNT_LIMITS, RESERVED_EMAIL_TLDS } from '@/config/account';

const VN_PHONE_REGEX = /^(0|\+84)[35789][0-9]{8}$/;
// Không có dấu chấm đầu, cuối hoặc liền nhau; đuôi tên miền từ 2 chữ
const ACCOUNT_EMAIL_REGEX =
  /^[^\s@.,;:<>()[\]\\"]+(\.[^\s@.,;:<>()[\]\\"]+)*@([\p{L}\p{M}\p{N}]([\p{L}\p{M}\p{N}-]*[\p{L}\p{M}\p{N}])?\.)+([\p{L}\p{M}]{2,}|xn--[a-z0-9-]+)$/iu;

/** Chuẩn hóa số điện thoại Việt Nam (bỏ khoảng trắng, dấu gạch ngang và dấu chấm). */
export function normalizeVnPhone(value: string): string {
  return value.trim().replace(/[\s\-.]+/g, '');
}

/** Kiểm tra số điện thoại di động Việt Nam (bỏ qua khoảng trắng, gạch ngang, dấu chấm). */
export function isValidVnPhone(value: string): boolean {
  return VN_PHONE_REGEX.test(normalizeVnPhone(value));
}

/** Lỗi họ tên của người dùng phần mềm; chuỗi rỗng là hợp lệ. */
export function getFullNameError(value: string): string {
  const { length } = value.trim();
  if (length === 0) return 'Vui lòng nhập họ và tên';
  if (length < ACCOUNT_LIMITS.fullNameMin) return `Họ và tên tối thiểu ${ACCOUNT_LIMITS.fullNameMin} ký tự`;
  if (length > ACCOUNT_LIMITS.fullNameMax) return `Họ và tên tối đa ${ACCOUNT_LIMITS.fullNameMax} ký tự`;
  return '';
}

/** Lỗi email của người dùng phần mềm; chuỗi rỗng là hợp lệ. */
export function getAccountEmailError(value: string): string {
  const email = value.trim();
  if (!email) return 'Vui lòng nhập địa chỉ email';
  if (email.length > ACCOUNT_LIMITS.emailMax) return `Email tối đa ${ACCOUNT_LIMITS.emailMax} ký tự`;
  if (!ACCOUNT_EMAIL_REGEX.test(email)) return 'Email không đúng định dạng (vd: name@gmail.com)';
  const tld = email.slice(email.lastIndexOf('.') + 1).toLowerCase();
  return RESERVED_EMAIL_TLDS.includes(tld) ? `Tên miền đuôi .${tld} không dùng được cho email` : '';
}
