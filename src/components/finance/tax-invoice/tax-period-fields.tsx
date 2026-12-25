import { Input } from '@/components';
import { Select } from '@/components-remake';

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1), label: `Tháng ${i + 1}` }));

interface Props {
  month: number;
  year: number;
  onChange: (period: { month: number; year: number }) => void;
}

/** Kỳ kê khai đã lưu của hóa đơn; không tự nhảy theo ngày hóa đơn */
export function TaxPeriodFields({ month, year, onChange }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Select label="Kỳ kê khai - tháng" side value={String(month)} options={MONTH_OPTIONS} onChange={(v) => onChange({ month: Number(v), year })} />
      <Input label="Kỳ kê khai - năm" type="number" min={2000} max={2100} fullWidth value={year || ''} onChange={(e) => onChange({ month, year: Number(e.target.value) })} />
    </div>
  );
}
