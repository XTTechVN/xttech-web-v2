import { SUPPLIER_PRICE_STATUS_OPTIONS } from '@/config';

export const PRICE_LIST_PAGE_SIZE = 30;

// Khóa cache React Query của màn bảng giá NCC
export const PRICE_LIST_KEY = 'supplier-price-lists';
export const PRICE_LIST_STATS_KEY = 'supplier-price-lists-stats';
export const PRICE_LIST_DETAIL_KEY = 'supplier-price-list';
/** Catalog của một bảng giá (`GET /{id}/catalog`): ['supplier-price-list-catalog', id]; làm mới khi lưu nội dung */
export const PRICE_LIST_CATALOG_KEY = 'supplier-price-list-catalog';

export const PRICE_LIST_STATUS_FILTER = SUPPLIER_PRICE_STATUS_OPTIONS;

export interface PriceListFormState {
  supplierId: string;
  code: string;
  name: string;
  effectiveFrom: string;
  effectiveTo: string;
  includesShipping: boolean;
  includesInstallation: boolean;
  leadTimeNote: string;
  paymentTerms: string;
  warrantyNote: string;
  note: string;
}

export const EMPTY_PRICE_LIST_FORM: PriceListFormState = {
  supplierId: '',
  code: '',
  name: '',
  effectiveFrom: '',
  effectiveTo: '',
  includesShipping: false,
  includesInstallation: false,
  leadTimeNote: '',
  paymentTerms: '',
  warrantyNote: '',
  note: '',
};

// Khai báo giá cho một mẫu cửa (drawer "Khai báo giá")
export const DOOR_PRICE_CODE_PREFIX = 'GIA';
export const DOOR_PRICE_NAME_PREFIX = 'Giá';
export const DOOR_PRICE_LIST_LIMIT = 200;
