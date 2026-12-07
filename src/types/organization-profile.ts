export type RepresentativeSalutation = 'mr' | 'ms';

export type OrganizationImageKind = 'logo' | 'bank_qr' | 'seal';

// Các trường chữ của hồ sơ doanh nghiệp; trường chưa nhập trả null
export interface OrganizationTextFields {
  legalName: string | null;
  shortName: string | null;
  brandName: string | null;
  taxCode: string | null;
  city: string | null;
  headOfficeAddress: string | null;
  factoryAddress: string | null;
  phone: string | null;
  mobile: string | null;
  email: string | null;
  representativeSalutation: RepresentativeSalutation | null;
  representativeName: string | null;
  representativeRole: string | null;
  technicalContactName: string | null;
  technicalContactRole: string | null;
  technicalContactPhone: string | null;
  bankAccountNumber: string | null;
  bankAccountHolder: string | null;
  bankName: string | null;
  bankBranch: string | null;
  quotationTitle: string | null;
}

export type OrganizationProfileInput = OrganizationTextFields;

// Thông tin bên bán đi kèm chứng từ (báo giá, hợp đồng)
export interface CompanyInfo extends OrganizationTextFields {
  logoPath: string | null;
}

export interface OrganizationProfileResponse extends CompanyInfo {
  bankQrPath: string | null;
  sealPath: string | null;
  isConfigured: boolean;
  updatedAt: string | null;
}

// Đầu phiếu sản xuất: không kèm thông tin ngân hàng
export type Letterhead = Pick<
  CompanyInfo,
  | 'legalName'
  | 'brandName'
  | 'taxCode'
  | 'headOfficeAddress'
  | 'factoryAddress'
  | 'phone'
  | 'mobile'
  | 'email'
  | 'logoPath'
>;
