import { Tag } from '@/components-remake';
import {
  FIXED_ASSET_DEPRECIATION_STATE_MAP,
  FIXED_ASSET_STATUS_MAP,
} from '@/config/finance-fixed-asset';
import type { FixedAssetDepreciationState, FixedAssetStatus } from '@/types';

export function FixedAssetStatusTag({ status }: { status: FixedAssetStatus }) {
  const meta = FIXED_ASSET_STATUS_MAP[status];
  return <Tag tone={meta?.tone ?? 'slate'}>{meta?.label ?? status}</Tag>;
}

export function FixedAssetStateTag({ state }: { state: FixedAssetDepreciationState }) {
  const meta = FIXED_ASSET_DEPRECIATION_STATE_MAP[state];
  return <Tag tone={meta?.tone ?? 'slate'}>{meta?.label ?? state}</Tag>;
}

/** Trạng thái sử dụng; tài sản đã thanh lý thì chỉ hiện nhãn thanh lý, còn lại hiện tình trạng khấu hao */
export function FixedAssetStatusTags({
  status,
  state,
}: {
  status: FixedAssetStatus;
  state: FixedAssetDepreciationState;
}) {
  if (status === 'disposed') return <FixedAssetStatusTag status={status} />;
  return <FixedAssetStateTag state={state} />;
}
