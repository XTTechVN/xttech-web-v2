import type { OrganizationRegisterValues } from '@/types';
import { isValidEmail, isValidVnPhone, normalizeVnPhone } from './validators';

// "Công ty Xuân Tiệp" -> "cong_ty_xuan_tiep": bỏ dấu, chữ thường, nối bằng _
export const toOrgCode = (name: string) =>
  name
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50);

const lengthError = (value: string, min: number, max: number, label: string) => {
  const length = value.trim().length;
  if (length === 0) return `Vui lòng nhập ${label}`;
  if (length < min) return `Tối thiểu ${min} ký tự`;
  if (length > max) return `Tối đa ${max} ký tự`;
  return '';
};

/** Lỗi của một ô trong form đăng ký doanh nghiệp; chuỗi rỗng là hợp lệ. */
export function getRegisterFieldError(field: keyof OrganizationRegisterValues, value: string): string {
  switch (field) {
    case 'name':
      return lengthError(value, 2, 255, 'tên doanh nghiệp');
    case 'code':
      return lengthError(value, 3, 50, 'mã doanh nghiệp');
    case 'adminFullName':
      return lengthError(value, 1, 100, 'họ và tên');
    case 'adminPhoneNumber':
      if (!normalizeVnPhone(value)) return 'Vui lòng nhập số điện thoại';
      return isValidVnPhone(value) ? '' : 'Số điện thoại Việt Nam không hợp lệ (vd: 0912345678 hoặc +84912345678)';
    case 'adminEmail':
      if (!value.trim()) return 'Vui lòng nhập địa chỉ email';
      return isValidEmail(value) ? '' : 'Email không đúng định dạng';
    case 'adminUsername':
      return lengthError(value, 3, 50, 'tên đăng nhập');
    case 'adminPassword':
      // Mật khẩu không cắt khoảng trắng
      return value.length >= 8 ? '' : 'Mật khẩu tối thiểu 8 ký tự';
  }
}
