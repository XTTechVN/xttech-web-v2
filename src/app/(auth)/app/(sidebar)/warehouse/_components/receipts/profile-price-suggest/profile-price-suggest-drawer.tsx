'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { TriangleAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { applyReceiptProfilePrices } from '@/actions';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { useCan } from '@/hooks';
import type { ProfilePriceSuggestion } from '@/types';
import { getErrorCode, showErrorToast } from '@/utils';
import { ProfilePriceCard } from './profile-price-card';
import { parsePricePerKg, roundToThousand } from './price-utils';

export interface ProfilePriceSuggestState {
  receiptId: number;
  suggestions: ProfilePriceSuggestion[];
}

interface Props {
  state: ProfilePriceSuggestState | null;
  onClose: () => void;
}

const WARNING =
  'Giá mới áp dụng cho mọi thanh tính theo cân nặng cùng màu này (báo giá nháp, BOM, phân tích vật tư, kể cả phân tích vật tư của báo giá đã khóa). Giá bán báo giá đã khóa không đổi. Giá chưa VAT.';

// Cảnh báo sau khi duyệt phiếu nhập: giá nhập/kg cao hơn giá danh mục; cho cập nhật thẳng vào hệ màu của hãng
export function ProfilePriceSuggestDrawer({ state, onClose }: Props) {
  return (
    <Drawer isOpen={state != null} onClose={onClose} label="Giá nhập cao hơn giá danh mục" width={720}>
      {state && <Content key={state.receiptId} state={state} onClose={onClose} />}
    </Drawer>
  );
}

function Content({ state, onClose }: { state: ProfilePriceSuggestState; onClose: () => void }) {
  const { receiptId, suggestions } = state;
  const { can } = useCan();
  const editable = can('catalog:update');
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Record<number, string>>(() =>
    Object.fromEntries(suggestions.map((s) => [s.brandColorId, String(roundToThousand(s.suggestedPricePerKg))])),
  );
  const [selected, setSelected] = useState<Set<number>>(() => new Set(suggestions.map((s) => s.brandColorId)));

  const refresh = () => {
    for (const key of ['brand-colors', 'brands', 'profile-bars']) void queryClient.invalidateQueries({ queryKey: [key] });
    void queryClient.invalidateQueries({ queryKey: ['warehouse', 'receipt', receiptId] });
  };

  const chosen = suggestions.filter((s) => selected.has(s.brandColorId));
  const allValid = chosen.length > 0 && chosen.every((s) => parsePricePerKg(values[s.brandColorId] ?? '') != null);

  const apply = useMutation({
    mutationFn: () =>
      applyReceiptProfilePrices(receiptId, {
        items: chosen.map((s) => ({
          brandColorId: s.brandColorId,
          oldPricePerKg: s.oldPricePerKg,
          newPricePerKg: parsePricePerKg(values[s.brandColorId] ?? '') ?? 0,
        })),
      }),
    onSuccess: (res) => {
      const applied = res.items.filter((i) => i.applied).length;
      toast.success(applied > 0 ? `Đã cập nhật giá/kg cho ${applied} màu` : 'Giá danh mục đã đúng, không có gì thay đổi');
      refresh();
      onClose();
    },
    onError: (e) => {
      if (getErrorCode(e) === 'PRICE_CHANGED') {
        toast.error('Giá danh mục đã thay đổi, vui lòng mở lại phiếu');
        refresh();
        onClose();
        return;
      }
      showErrorToast(e, 'Không thể cập nhật giá danh mục');
    },
  });

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  return (
    <>
      <DrawerHeader compact title="Giá nhập cao hơn giá danh mục" onClose={onClose} />
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <p className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <TriangleAlert size={18} className="mt-0.5 flex-none" />
            <span className="whitespace-normal">{WARNING}</span>
          </p>
          {!editable && <p className="text-sm font-medium text-slate-700">Cần người có quyền danh mục cập nhật giá.</p>}
          {suggestions.map((s) => (
            <ProfilePriceCard
              key={s.brandColorId}
              suggestion={s}
              editable={editable}
              checked={selected.has(s.brandColorId)}
              value={values[s.brandColorId] ?? ''}
              disabled={apply.isPending}
              onToggle={() => toggle(s.brandColorId)}
              onChange={(v) => setValues((prev) => ({ ...prev, [s.brandColorId]: v }))}
            />
          ))}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <Button variant="outline" disabled={apply.isPending} onClick={onClose}>
          {editable ? 'Bỏ qua' : 'Đóng'}
        </Button>
        {editable && (
          <Button loading={apply.isPending} disabled={!allValid || apply.isPending} onClick={() => apply.mutate()}>
            Cập nhật giá danh mục
          </Button>
        )}
      </DrawerFooter>
    </>
  );
}
