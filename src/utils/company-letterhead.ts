// Nơi duy nhất dựng dòng chữ về bên bán trên chứng từ: đầu báo giá, đầu phiếu sản xuất, đầu phiếu kho, Bên B hợp đồng.
// Trả về chuỗi thuần; nơi hiển thị phải render dạng text (hoặc escape khi ghép HTML).
import { COMPANY_BLANK_TEXT, REPRESENTATIVE_SALUTATION_MAP } from '@/config/organization-profile';
import type { CompanyInfo, Letterhead } from '@/types';

type Value = string | null | undefined;

// Gộp khoảng trắng: dòng hai cột của hợp đồng tách theo cụm từ 3 dấu cách trở lên
const clean = (value: Value): string => (value ?? '').replace(/\s+/g, ' ').trim();
const orBlank = (value: Value): string => clean(value) || COMPANY_BLANK_TEXT;
// Dòng tùy chọn (nhà máy, di động, kỹ thuật): không có dữ liệu thì bỏ cả dòng
const optional = (label: string, value: Value): string | null => (clean(value) ? `${label}${clean(value)}` : null);
const compact = (lines: (string | null)[]): string[] => lines.filter((line): line is string => line !== null);

const COLUMN_GAP = '          ';

export function buildQuotationLetterhead(seller: CompanyInfo) {
  const mobile = optional(' - DĐ: ', seller.mobile) ?? '';
  return {
    name: orBlank(seller.legalName),
    lines: compact([
      `Trụ sở: ${orBlank(seller.headOfficeAddress)}`,
      optional('Nhà máy sx: ', seller.factoryAddress),
      `Tài khoản NH số: ${orBlank(seller.bankAccountNumber)}, tại ${orBlank(seller.bankName)} - CN ${orBlank(seller.bankBranch)}`,
      `ĐT: ${orBlank(seller.phone)}${mobile}`,
      `Email: ${orBlank(seller.email)}`,
    ]),
  };
}

// Tên ký bên công ty trên báo giá
export const buildCompanySignName = (seller: CompanyInfo): string =>
  clean(seller.shortName) || orBlank(seller.legalName);

export function buildProductionLetterhead(seller: Letterhead) {
  return {
    name: clean(seller.brandName) || orBlank(seller.legalName),
    addressLines: compact([
      `Trụ sở: ${orBlank(seller.headOfficeAddress)}`,
      optional('Nhà máy sx: ', seller.factoryAddress),
    ]),
    contactLine: compact([
      `ĐT: ${orBlank(seller.phone)}`,
      optional('DĐ: ', seller.mobile),
      `Email: ${orBlank(seller.email)}`,
      `MST: ${orBlank(seller.taxCode)}`,
    ]).join(' | '),
  };
}

// Phiếu kho in tên pháp nhân, không lấy tên thương hiệu trước như phiếu sản xuất
export const buildWarehouseLetterhead = (seller: Letterhead) => ({
  ...buildProductionLetterhead(seller),
  name: orBlank(seller.legalName),
});

// Khối Bên B của hợp đồng; seller null khi bản nháp chưa tải xong
export function buildContractPartyB(seller: CompanyInfo | null) {
  const salutation = seller?.representativeSalutation
    ? `${REPRESENTATIVE_SALUTATION_MAP[seller.representativeSalutation]}: `
    : '';
  const mobile = optional(`${COLUMN_GAP}DĐ: `, seller?.mobile) ?? '';
  const technicalName = clean(seller?.technicalContactName);
  const technicalRole = clean(seller?.technicalContactRole);

  return {
    name: orBlank(seller?.legalName),
    lines: compact([
      `Địa chỉ: ${orBlank(seller?.headOfficeAddress)}`,
      `Mã số thuế: ${orBlank(seller?.taxCode)}`,
      `Tài khoản NH số: ${orBlank(seller?.bankAccountNumber)} tại ${orBlank(seller?.bankName)}, Chi nhánh ${orBlank(seller?.bankBranch)}`,
      `Điện thoại: ${orBlank(seller?.phone)}${mobile}`,
      `Đại diện bởi: ${salutation}${orBlank(seller?.representativeName)}${COLUMN_GAP}Chức vụ: ${orBlank(seller?.representativeRole)}`,
      technicalName || technicalRole
        ? `Kỹ thuật: ${orBlank(technicalName)}${COLUMN_GAP}Chức vụ: ${orBlank(technicalRole)}`
        : null,
      optional('Điện thoại: ', seller?.technicalContactPhone),
    ]),
  };
}

// Giá trị cho các biến bên bán trong mẫu hợp đồng; chuỗi rỗng sẽ được điền dấu chấm
export const buildSellerContractValues = (seller: CompanyInfo | null): Record<string, string> => ({
  ten_ben_B: clean(seller?.legalName),
  stk_B: clean(seller?.bankAccountNumber),
  chu_tk_B: clean(seller?.bankAccountHolder),
  ngan_hang_B: clean(seller?.bankName),
  chi_nhanh_B: clean(seller?.bankBranch),
  noi_ky: clean(seller?.city),
});
