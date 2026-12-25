import { Select } from '@/components-remake';
import { MoneyField } from '@/components/finance/tax-invoice';
import { VAT_RATE_OPTIONS } from '@/config/finance';
import type { VatRate } from '@/types';

interface Props {
  /** Hóa đơn điều chỉnh nhập được số âm */
  signed: boolean;
  taxableAmount: number;
  vatRate: VatRate | '';
  vatAmount: number;
  totalAmount: number;
  onTaxableChange: (value: number) => void;
  onVatRateChange: (value: VatRate) => void;
  onVatChange: (value: number) => void;
  onTotalChange: (value: number) => void;
}

export function TaxInvoiceAmountFields({ signed, taxableAmount, vatRate, vatAmount, totalAmount, onTaxableChange, onVatRateChange, onVatChange, onTotalChange }: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <MoneyField signed={signed} label="Tiền chưa thuế" value={taxableAmount} onChange={onTaxableChange} />
      <Select label="Thuế suất" side value={vatRate} placeholder="Chọn thuế suất" onChange={(v) => onVatRateChange(v as VatRate)} options={VAT_RATE_OPTIONS} />
      <MoneyField signed={signed} label="Tiền thuế GTGT" value={vatAmount} onChange={onVatChange} />
      <MoneyField signed={signed} label="Tổng thanh toán" value={totalAmount} onChange={onTotalChange} />
    </div>
  );
}
