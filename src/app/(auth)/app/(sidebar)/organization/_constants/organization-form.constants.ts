import type { OrganizationTextFields } from '@/types';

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
