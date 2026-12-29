import type { BusinessInfoStage } from '@/types/me';
import type { OrganizationImageKind, OrganizationTextFields, RepresentativeSalutation } from '@/types/organization-profile';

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

export interface ProfileFieldConfig {
  key: keyof OrganizationTextFields;
  label: string;
  maxLength: number;
  type?: 'tel' | 'email' | 'salutation';
  placeholder?: string;
  /** Chiếm cả hàng */
  wide?: boolean;
}

export interface ProfileFieldGroup {
  title: string;
  hint?: string;
  fields: ProfileFieldConfig[];
}

export const PROFILE_FIELD_GROUPS: ProfileFieldGroup[] = [
  {
    title: 'Nhận diện',
    fields: [
      { key: 'legalName', label: 'Tên pháp nhân (bắt buộc để lập hợp đồng)', maxLength: 255, wide: true },
      { key: 'shortName', label: 'Tên viết tắt', maxLength: 255, placeholder: 'Dùng ở chỗ ký trên báo giá' },
      { key: 'brandName', label: 'Tên thương hiệu', maxLength: 255, placeholder: 'Dùng ở đầu phiếu sản xuất' },
      { key: 'taxCode', label: 'Mã số thuế', maxLength: 50 },
      { key: 'city', label: 'Tỉnh / thành phố', maxLength: 255, placeholder: 'Nơi ghi trước ngày tháng' },
    ],
  },
  {
    title: 'Liên hệ',
    fields: [
      { key: 'headOfficeAddress', label: 'Địa chỉ trụ sở', maxLength: 500, wide: true },
      { key: 'factoryAddress', label: 'Địa chỉ nhà máy (không bắt buộc)', maxLength: 500, wide: true },
      { key: 'phone', label: 'Điện thoại', maxLength: 100, type: 'tel' },
      { key: 'mobile', label: 'Di động (không bắt buộc)', maxLength: 100, type: 'tel' },
      { key: 'email', label: 'Email', maxLength: 255, type: 'email', wide: true },
    ],
  },
  {
    title: 'Người đại diện',
    fields: [
      { key: 'representativeSalutation', label: 'Danh xưng', maxLength: 2, type: 'salutation' },
      { key: 'representativeName', label: 'Họ tên người đại diện', maxLength: 255 },
      { key: 'representativeRole', label: 'Chức vụ người đại diện', maxLength: 255 },
    ],
  },
  {
    title: 'Phụ trách kỹ thuật',
    hint: 'Không bắt buộc; để trống thì hợp đồng không in phần này',
    fields: [
      { key: 'technicalContactName', label: 'Họ tên phụ trách kỹ thuật', maxLength: 255 },
      { key: 'technicalContactRole', label: 'Chức vụ phụ trách kỹ thuật', maxLength: 255 },
      { key: 'technicalContactPhone', label: 'Điện thoại phụ trách kỹ thuật', maxLength: 100, type: 'tel' },
    ],
  },
  {
    title: 'Tài khoản ngân hàng',
    fields: [
      { key: 'bankAccountNumber', label: 'Số tài khoản', maxLength: 50 },
      { key: 'bankAccountHolder', label: 'Chủ tài khoản', maxLength: 255 },
      { key: 'bankName', label: 'Ngân hàng', maxLength: 255 },
      { key: 'bankBranch', label: 'Chi nhánh', maxLength: 255 },
    ],
  },
  {
    title: 'Chứng từ',
    fields: [
      {
        key: 'quotationTitle',
        label: 'Tiêu đề báo giá',
        maxLength: 255,
        placeholder: 'Để trống sẽ in “BẢNG BÁO GIÁ”',
        wide: true,
      },
    ],
  },
];

// Popup yêu cầu bổ sung thông tin doanh nghiệp. Trường bắt buộc và định dạng mã số thuế phải khớp backend,
// lệch nhau thì popup hiện lại mãi.
export type BusinessInfoFieldKey = 'legalName' | 'taxCode' | 'headOfficeAddress' | 'representativeName' | 'phone';

export interface BusinessInfoFieldConfig {
  key: BusinessInfoFieldKey;
  label: string;
  maxLength: number;
  type?: 'tel';
  placeholder?: string;
}

export const BUSINESS_INFO_FIELDS: BusinessInfoFieldConfig[] = [
  { key: 'legalName', label: 'Tên pháp nhân', maxLength: 255 },
  { key: 'taxCode', label: 'Mã số thuế', maxLength: 50 },
  { key: 'headOfficeAddress', label: 'Địa chỉ trụ sở', maxLength: 500 },
  { key: 'representativeName', label: 'Họ tên người đại diện', maxLength: 255 },
  { key: 'phone', label: 'Điện thoại', maxLength: 100, type: 'tel' },
];

// Kiểm sau khi trim: 10 số, 10 số kèm mã chi nhánh 3 số, hoặc 12 số
export const TAX_CODE_PATTERN = /^([0-9]{10}(-[0-9]{3})?|[0-9]{12})$/;
export const TAX_CODE_ERROR = 'Mã số thuế gồm 10 chữ số, 10 chữ số kèm “-” và 3 số chi nhánh, hoặc 12 chữ số';

export const ORG_INFO_SNOOZE_KEY = 'xt-org-info-snooze';

export const BUSINESS_INFO_TEXT: {
  title: string;
  intro: Record<BusinessInfoStage, string>;
  loadError: string;
  saveError: string;
  save: string;
  snooze: string;
  retry: string;
  signOut: string;
  skip: string;
} = {
  title: 'Thông tin doanh nghiệp',
  intro: {
    remind: 'Thông tin này được in trên báo giá và hợp đồng. Vui lòng bổ sung để hoàn tất hồ sơ doanh nghiệp.',
    required: 'Vui lòng nhập đủ các thông tin dưới đây để tiếp tục sử dụng phần mềm.',
  },
  loadError: 'Không tải được hồ sơ doanh nghiệp. Vui lòng kiểm tra kết nối rồi thử lại.',
  saveError: 'Không thể lưu thông tin doanh nghiệp',
  save: 'Lưu',
  snooze: 'Để sau',
  retry: 'Thử lại',
  signOut: 'Đăng xuất',
  skip: 'Bỏ qua lần này',
};
