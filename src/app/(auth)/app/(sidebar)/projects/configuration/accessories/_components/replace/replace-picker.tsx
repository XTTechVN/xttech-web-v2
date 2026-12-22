'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getAccessories } from '@/actions';
import { Textarea } from '@/components';
import { Chip, DrawerSection, InfoRow, Select, Tag } from '@/components-remake';
import { REPLACEMENT_ON_DUPLICATE_OPTIONS } from '@/config';
import { formatAccessoryUnit, type Accessory, type ReplacementOnDuplicate } from '@/types';
import { formatCurrency } from '@/utils';

const REASON_MAX = 500;

interface Props {
  oldAccessory: Accessory;
  newId: string;
  onNewChange: (id: string) => void;
  onDuplicate: ReplacementOnDuplicate;
  onDuplicateChange: (value: ReplacementOnDuplicate) => void;
  reason: string;
  onReasonChange: (value: string) => void;
}

// Bước 1: phụ kiện cũ (đã biết), chọn phụ kiện mới, cách xử lý combo đã có phụ kiện mới, lý do
export function ReplacePicker({ oldAccessory: a, newId, onNewChange, onDuplicate, onDuplicateChange, reason, onReasonChange }: Props) {
  const listQuery = useQuery({
    queryKey: ['all-accessories-dropdown', 'replace-picker'],
    queryFn: async () => (await getAccessories({ limit: 9999, offset: 0, allowDeleted: false, isActive: true })).items,
  });
  const options = useMemo(
    () =>
      (listQuery.data ?? [])
        .filter((x) => x.id !== a.id)
        .map((x) => ({
          value: String(x.id),
          label: x.code ? `${x.code} · ${x.name}` : x.name,
          hint: [x.brand?.name, formatAccessoryUnit(x.unit), formatCurrency(x.costPrice || 0)].filter(Boolean).join(' · '),
        })),
    [listQuery.data, a.id],
  );

  return (
    <>
      <DrawerSection title="Phụ kiện cũ (sẽ được thay)">
        <InfoRow label="Phụ kiện">
          <span className="font-medium">{a.name}</span>
          {a.code && (
            <span className="ml-2 align-middle">
              <Tag tone="blue">{a.code}</Tag>
            </span>
          )}
        </InfoRow>
        <InfoRow label="Đơn vị tính">{formatAccessoryUnit(a.unit) || '–'}</InfoRow>
        <InfoRow label="Giá nhập">{formatCurrency(a.costPrice || 0)}</InfoRow>
      </DrawerSection>

      <DrawerSection title="Phụ kiện mới" hint="(hãng gửi thay thế)">
        <Select
          side
          searchable
          label="Chọn phụ kiện mới"
          placeholder="Tìm theo mã hoặc tên phụ kiện..."
          value={newId}
          options={options}
          loading={listQuery.isLoading}
          onChange={onNewChange}
        />
        {listQuery.isError && (
          <p className="text-xs text-red-600">
            Không tải được danh sách phụ kiện.{' '}
            <button type="button" className="font-medium underline" onClick={() => listQuery.refetch()}>
              Thử lại
            </button>
          </p>
        )}
      </DrawerSection>

      <DrawerSection title="Khi combo đã có sẵn phụ kiện mới">
        <div className="flex flex-col gap-2">
          {REPLACEMENT_ON_DUPLICATE_OPTIONS.map((o) => (
            <Chip key={o.value} selected={onDuplicate === o.value} onClick={() => onDuplicateChange(o.value)} className="text-left">
              {o.label}
            </Chip>
          ))}
        </div>
      </DrawerSection>

      <DrawerSection title="Lý do" hint="(không bắt buộc)">
        <Textarea
          rows={2}
          maxLength={REASON_MAX}
          value={reason}
          onChange={(e) => onReasonChange(e.target.value)}
          placeholder="Ví dụ: Hãng ngừng sản xuất mã cũ, thay bằng mã mới"
          aria-label="Lý do thay thế"
        />
      </DrawerSection>
    </>
  );
}
