import { Tag } from '@/components-remake';

interface Props {
  includesShipping: boolean;
  includesInstallation: boolean;
}

// Hai nhãn "đã gồm / chưa gồm" vận chuyển, lắp đặt của bảng giá NCC. Chỉ là nhãn, không tham gia tính giá vốn
export function PriceFlags({ includesShipping, includesInstallation }: Props) {
  return (
    <p className="flex flex-wrap items-center gap-1.5">
      <Tag tone={includesShipping ? 'teal' : 'slate'}>{includesShipping ? 'Đã gồm vận chuyển' : 'Chưa gồm vận chuyển'}</Tag>
      <Tag tone={includesInstallation ? 'teal' : 'slate'}>{includesInstallation ? 'Đã gồm lắp đặt' : 'Chưa gồm lắp đặt'}</Tag>
    </p>
  );
}
