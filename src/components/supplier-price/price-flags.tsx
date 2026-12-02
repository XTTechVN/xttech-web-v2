import { Tag } from '@/components-remake';
import { PRICE_VAT_DOUBLE_WARNING } from '@/config';

interface Props {
  includesVat: boolean;
  includesShipping: boolean;
  includesInstallation: boolean;
  /** Hiện thêm cảnh báo ngắn khi giá NCC đã gồm VAT (báo giá khách có thể bị tính VAT hai lần) */
  showVatWarning?: boolean;
}

// Ba nhãn "đã gồm / chưa gồm" của bảng giá NCC. Chỉ là nhãn, không tham gia tính giá vốn
export function PriceFlags({ includesVat, includesShipping, includesInstallation, showVatWarning }: Props) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="flex flex-wrap items-center gap-1.5">
        <Tag tone={includesVat ? 'teal' : 'slate'}>{includesVat ? 'Đã gồm VAT' : 'Chưa gồm VAT'}</Tag>
        <Tag tone={includesShipping ? 'teal' : 'slate'}>{includesShipping ? 'Đã gồm vận chuyển' : 'Chưa gồm vận chuyển'}</Tag>
        <Tag tone={includesInstallation ? 'teal' : 'slate'}>{includesInstallation ? 'Đã gồm lắp đặt' : 'Chưa gồm lắp đặt'}</Tag>
      </p>
      {showVatWarning && includesVat && <p className="text-xs leading-relaxed text-amber-800">{PRICE_VAT_DOUBLE_WARNING}</p>}
    </div>
  );
}
