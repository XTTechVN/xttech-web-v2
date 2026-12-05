'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { activateSupplierPriceList, validateSupplierPriceList } from '@/actions';
import { Button, ConfirmDelete, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, TabState } from '@/components-remake';
import { SUPPLIER_PRICE_ACTIVE_KEY } from '@/config';
import type { SupplierPriceListBrief } from '@/types';
import queryClient from '@/utils/query';
import { getPriceListErrorMessage } from '@/utils/supplier-price';
import { PRICE_LIST_DETAIL_KEY, PRICE_LIST_KEY, PRICE_LIST_STATS_KEY } from '../_constants/supplier-price-lists.constants';

interface Props {
  priceList: SupplierPriceListBrief | null;
  onClose: () => void;
  onActivated: () => void;
}

// Kiểm tra đủ điều kiện kích hoạt (GET /validation) rồi mới cho kích hoạt
export function ActivateDrawer({ priceList, onClose, onActivated }: Props) {
  const [confirming, setConfirming] = useState(false);
  const id = priceList?.id ?? null;

  const validation = useQuery({
    queryKey: [PRICE_LIST_DETAIL_KEY, id, 'validation'],
    queryFn: () => validateSupplierPriceList(id as number),
    enabled: id !== null,
    gcTime: 0,
  });

  const activate = useMutation({
    mutationFn: () => activateSupplierPriceList(id as number),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_KEY] });
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_STATS_KEY] });
      queryClient.invalidateQueries({ queryKey: [PRICE_LIST_DETAIL_KEY] });
      queryClient.resetQueries({ queryKey: [SUPPLIER_PRICE_ACTIVE_KEY] });
      toast.success('Đã kích hoạt bảng giá');
      setConfirming(false);
      onActivated();
    },
    onError: (e) => {
      setConfirming(false);
      toast.error(getPriceListErrorMessage(e, 'Không thể kích hoạt bảng giá'));
      validation.refetch();
    },
  });

  const issues = validation.data?.issues ?? [];
  const errors = issues.filter((i) => i.severity === 'error');
  const canActivate = !!validation.data?.canActivate && errors.length === 0;

  return (
    <>
      <Drawer isOpen={!!priceList} onClose={onClose} label="Kích hoạt bảng giá" width={520}>
        <DrawerHeader compact title="Kích hoạt bảng giá" onClose={onClose} />
        <DrawerBody>
          <div className="flex flex-col gap-4 pt-4">
            <p className="text-sm leading-relaxed text-slate-600">
              Kích hoạt <strong className="font-semibold text-slate-900">{priceList?.name}</strong> (v{priceList?.version}) sẽ lưu trữ bảng giá đang hiệu lực của
              nhà cung cấp này. Cửa đã chọn trước đó giữ nguyên giá đã đóng băng; bảng giá mới chỉ áp cho cửa tạo sau.
            </p>
            <DrawerSection title="Kết quả kiểm tra">
              <TabState
                loading={validation.isLoading}
                error={validation.isError}
                onRetry={() => validation.refetch()}
                empty={false}
                emptyText=""
              >
                {issues.length === 0 ? (
                  <p className="flex items-center gap-2 text-sm text-green-800">
                    <CheckCircle2 size={16} aria-hidden /> Không phát hiện vấn đề nào.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {issues.map((i, idx) => (
                      <li key={`${i.code}-${i.itemCode ?? ''}-${idx}`} className="flex items-start gap-2 text-sm">
                        {i.severity === 'error' ? (
                          <XCircle size={16} className="mt-0.5 flex-none text-red-600" aria-label="Lỗi" />
                        ) : (
                          <AlertTriangle size={16} className="mt-0.5 flex-none text-amber-600" aria-label="Cảnh báo" />
                        )}
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          {i.itemCode && <span className="mr-1 font-mono text-xs text-slate-500">{i.itemCode}</span>}
                          {i.message}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </TabState>
              {!validation.isLoading && !validation.isError && !canActivate && (
                <p className="mt-3 text-sm font-medium text-red-700">Cần sửa các lỗi trên trước khi kích hoạt.</p>
              )}
            </DrawerSection>
          </div>
        </DrawerBody>
        <DrawerFooter>
          <div className="flex justify-end gap-2">
            <Button variant="outline" className="flex-1 md:flex-none" onClick={onClose}>
              Đóng
            </Button>
            <Button className="flex-1 md:flex-none" disabled={!canActivate || validation.isFetching} onClick={() => setConfirming(true)}>
              Kích hoạt
            </Button>
          </div>
        </DrawerFooter>
      </Drawer>
      <ConfirmDelete
        isOpen={confirming}
        title="Xác nhận kích hoạt bảng giá"
        tone="primary"
        confirmLabel="Kích hoạt"
        warning=""
        pending={activate.isPending}
        onClose={() => setConfirming(false)}
        onConfirm={() => activate.mutate()}
      >
        Kích hoạt <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{priceList?.name}</strong>? Bảng giá đang hiệu lực của nhà cung cấp sẽ được lưu trữ.
      </ConfirmDelete>
    </>
  );
}
