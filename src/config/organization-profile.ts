import type { OrganizationImageKind, RepresentativeSalutation } from '@/types/organization-profile';

export const REPRESENTATIVE_SALUTATION_MAP: Record<RepresentativeSalutation, string> = {
  mr: 'Ông',
  ms: 'Bà',
};

interface OrganizationImageMeta {
  label: string;
  hint: string;
  pathField: 'logoPath' | 'bankQrPath' | 'sealPath';
}

export const ORGANIZATION_IMAGE_KIND_MAP: Record<OrganizationImageKind, OrganizationImageMeta> = {
  logo: {
    label: 'Logo',
    hint: 'In ở đầu báo giá (xem trước, in, Excel) và phiếu sản xuất.',
    pathField: 'logoPath',
  },
  bank_qr: {
    label: 'Mã QR ngân hàng',
    hint: 'Chèn vào file Excel báo giá.',
    pathField: 'bankQrPath',
  },
  seal: {
    label: 'Con dấu và chữ ký',
    hint: 'Chỉ được chèn vào file Excel khi báo giá đã được duyệt. Báo giá chưa duyệt không có con dấu.',
    pathField: 'sealPath',
  },
};

// Chỉ nhận PNG, JPEG: định dạng chắc chắn nhúng được vào file Excel
export const ORGANIZATION_IMAGE_TYPES = ['image/png', 'image/jpeg'];
export const ORGANIZATION_IMAGE_MAX_SIZE = 5 * 1024 * 1024;

export const ORG_PROFILE_PATH = '/app/organization';
export const ORG_PROFILE_INCOMPLETE_CODE = 'ORG_PROFILE_INCOMPLETE';

// Chỗ chưa có dữ liệu trên chứng từ: để trống bằng dấu chấm, không lấy mặc định của doanh nghiệp khác
export const COMPANY_BLANK_TEXT = '……………';
