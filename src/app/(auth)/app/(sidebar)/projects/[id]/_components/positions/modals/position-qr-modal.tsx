'use client';

import React, { useEffect, useState } from 'react';
import { Loader2, Printer } from 'lucide-react';
import { getPositionQrImage } from '@/actions';
import { Button, Modal } from '@/components';
import type { ProjectDoorPosition } from '@/types';
import { formatGroupCodes } from '@/utils';

interface PositionQrModalProps {
  /** Các cửa của card được bấm; từ 2 cửa trở lên hiện danh sách tem, mỗi cửa một mã QR riêng */
  positions: ProjectDoorPosition[] | null;
  onClose: () => void;
}

const FETCH_BATCH_SIZE = 6;

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function PositionQrModal({ positions, onClose }: PositionQrModalProps) {
  const [images, setImages] = useState<Record<number, string>>({});
  const idsKey = positions?.map((p) => p.id).join(',') ?? '';
  const projectId = positions?.[0]?.projectId;
  const isMultiple = (positions?.length ?? 0) > 1;

  // Ảnh QR cần Bearer token nên tải dạng blob (theo từng đợt nhỏ); thu hồi object URL khi đóng
  useEffect(() => {
    if (!idsKey || projectId == null) return;
    const ids = idsKey.split(',').map(Number);
    const objectUrls: string[] = [];
    let isCancelled = false;

    const load = async () => {
      for (let i = 0; i < ids.length && !isCancelled; i += FETCH_BATCH_SIZE) {
        const batch = ids.slice(i, i + FETCH_BATCH_SIZE);
        const results = await Promise.allSettled(batch.map((id) => getPositionQrImage(projectId, id)));
        if (isCancelled) {
          results.forEach((r) => r.status === 'fulfilled' && URL.revokeObjectURL(r.value));
          return;
        }
        const loaded: Record<number, string> = {};
        results.forEach((r, index) => {
          if (r.status === 'fulfilled') {
            objectUrls.push(r.value);
            loaded[batch[index]] = r.value;
          }
        });
        setImages((prev) => ({ ...prev, ...loaded }));
      }
    };
    void load();

    return () => {
      isCancelled = true;
      setImages({});
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [idsKey, projectId]);

  const handlePrint = (targets: ProjectDoorPosition[]) => {
    const printable = targets.filter((p) => images[p.id]);
    if (!printable.length) return;
    const printWindow = window.open('', '_blank', 'width=420,height=520');
    if (!printWindow) return;
    const labels = printable
      .map(
        (p) =>
          `<div style="page-break-after:always;padding:8px"><img src="${images[p.id]}" style="width:300px"/>` +
          `<h2 style="margin:4px 0">${escapeHtml(p.code)}</h2><div>${p.width} × ${p.height} mm</div></div>`,
      )
      .join('');
    printWindow.document.write(
      `<html><head><title>${escapeHtml(printable.map((p) => p.code).join(', '))}</title></head>` +
        `<body style="text-align:center;font-family:sans-serif">${labels}</body></html>`,
    );
    printWindow.document.close();
    printWindow.onload = () => printWindow.print();
  };

  const single = !isMultiple ? positions?.[0] : undefined;
  const loadedCount = positions?.filter((p) => images[p.id]).length ?? 0;

  return (
    <Modal
      isOpen={Boolean(positions?.length)}
      onClose={onClose}
      title={
        isMultiple
          ? `Mã QR Hiện trường - ${positions?.length} cửa`
          : `Mã QR Hiện trường - ${single?.code || ''}`
      }
      className={isMultiple ? 'max-w-lg w-full text-center' : 'max-w-xs w-full text-center'}
    >
      <div className="space-y-4 py-2 flex flex-col items-center">
        {isMultiple && positions ? (
          <>
            <p
              className="w-full text-xs text-slate-500 [overflow-wrap:anywhere]"
              title={formatGroupCodes(positions.map((p) => p.code)).full}
            >
              Mỗi cửa có một tem QR riêng: {formatGroupCodes(positions.map((p) => p.code)).text}
            </p>
            <ul className="grid max-h-80 w-full grid-cols-2 gap-3 overflow-y-auto sm:grid-cols-3">
              {positions.map((p) => (
                <li key={p.id} className="flex flex-col items-center gap-1 rounded-block border border-slate-200 p-2">
                  <div className="flex size-28 items-center justify-center bg-white">
                    {images[p.id] ? (
                      <img src={images[p.id]} alt={`QR ${p.code}`} className="h-full w-full object-contain" />
                    ) : (
                      <Loader2 className="animate-spin text-slate-400" />
                    )}
                  </div>
                  <span className="max-w-full truncate text-xs font-bold text-slate-800" title={p.code}>
                    {p.code}
                  </span>
                  <button
                    type="button"
                    disabled={!images[p.id]}
                    onClick={() => handlePrint([p])}
                    aria-label={`In tem ${p.code}`}
                    title={`In tem ${p.code}`}
                    className="flex h-11 w-full items-center justify-center rounded-control border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-800 disabled:opacity-50 md:h-8 cursor-pointer"
                  >
                    <Printer size={13} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex w-full gap-2">
              <Button
                variant="outline"
                size="sm"
                fullWidth
                leftIcon={<Printer size={14} />}
                onClick={() => handlePrint(positions)}
                disabled={loadedCount === 0}
              >
                {`In tất cả (${loadedCount}/${positions.length} tem)`}
              </Button>
              <Button variant="outline" size="sm" fullWidth onClick={onClose}>
                Đóng
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex h-52 w-52 items-center justify-center rounded-block border border-slate-200 bg-white p-2">
              {single && images[single.id] ? (
                <img src={images[single.id]} alt={`QR ${single.code}`} className="h-full w-full object-contain" />
              ) : (
                <Loader2 className="animate-spin text-slate-400" />
              )}
            </div>
            <div className="text-xs text-slate-500 space-y-1">
              <span className="font-bold text-slate-800 block text-sm">
                {single?.width} × {single?.height} mm
              </span>
              <span>
                Dán lên bộ cửa. Quét sẽ mở trang chi tiết (số đo, thanh nhôm, ảnh, tiến độ) — thợ đăng nhập có thể báo
                tiến độ ngay.
              </span>
              {single?.qrUrl && <span className="block break-all text-[10px] text-slate-400">{single.qrUrl}</span>}
            </div>
            <div className="flex w-full gap-2">
              <Button
                variant="outline"
                size="sm"
                fullWidth
                leftIcon={<Printer size={14} />}
                onClick={() => single && handlePrint([single])}
                disabled={!single || !images[single.id]}
              >
                In tem
              </Button>
              <Button variant="outline" size="sm" fullWidth onClick={onClose}>
                Đóng
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
