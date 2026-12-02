import { SUPPLIER_PRICE_STATUS_OPTIONS } from '@/config';

export const PRICE_LIST_PAGE_SIZE = 30;

// Khóa cache React Query của màn bảng giá NCC
export const PRICE_LIST_KEY = 'supplier-price-lists';
export const PRICE_LIST_STATS_KEY = 'supplier-price-lists-stats';
export const PRICE_LIST_DETAIL_KEY = 'supplier-price-list';

export const PRICE_LIST_STATUS_FILTER = SUPPLIER_PRICE_STATUS_OPTIONS;

export interface PriceListFormState {
  supplierId: string;
  code: string;
  name: string;
  effectiveFrom: string;
  effectiveTo: string;
  includesVat: boolean;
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
  includesVat: false,
  includesShipping: false,
  includesInstallation: false,
  leadTimeNote: '',
  paymentTerms: '',
  warrantyNote: '',
  note: '',
};
