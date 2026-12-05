import { Tag } from '@/components-remake';
import { DOOR_PRICE_COVERAGE_MAP } from '@/config';
import type { DoorPriceCoverage } from '@/types';

// Nhãn tình trạng giá của mẫu cửa NCC; `unknown` (không quyền / đang tải / lỗi) không hiện gì để khỏi gắn nhãn sai
export function PriceCoverageTag({ coverage }: { coverage: DoorPriceCoverage | undefined }) {
  if (!coverage || coverage === 'unknown') return null;
  const m = DOOR_PRICE_COVERAGE_MAP[coverage];
  return (
    <span title={m.hint}>
      <Tag tone={m.tone}>{m.label}</Tag>
    </span>
  );
}
