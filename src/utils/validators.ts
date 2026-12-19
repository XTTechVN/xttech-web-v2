const VN_PHONE_REGEX = /^(0|\+84)[35789][0-9]{8}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Chuẩn hóa số điện thoại Việt Nam (bỏ khoảng trắng, dấu gạch ngang và dấu chấm). */
export function normalizeVnPhone(value: string): string {
  return value.trim().replace(/[\s\-.]+/g, '');
}

/** Kiểm tra số điện thoại di động Việt Nam (bỏ qua khoảng trắng, gạch ngang, dấu chấm). */
export function isValidVnPhone(value: string): boolean {
  return VN_PHONE_REGEX.test(normalizeVnPhone(value));
}

/** Kiểm tra định dạng email cơ bản (bỏ khoảng trắng hai đầu). */
export function isValidEmail(value: string): boolean {
  return EMAIL_REGEX.test(value.trim());
}
