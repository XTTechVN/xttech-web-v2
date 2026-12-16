'use client';

import React, { useState } from 'react';
import { CheckCircle2, ChevronDown, Link2, PenLine, XCircle } from 'lucide-react';
import { Badge, Button } from '@/components';
import { Tag } from '@/components-remake';
import { cn } from '@/utils/cn';
import type { AcceptanceStatus, ProjectAcceptance, ProjectDoorPosition } from '@/types';
import { AcceptanceDoorTile } from './acceptance-door-tile';
import { AcceptanceEvidence } from './acceptance-evidence';

const STATUS_MAP: Record<AcceptanceStatus, { label: string; variant: 'warning' | 'success' | 'danger' }> = {
  awaiting_customer: { label: 'Chờ khách ký', variant: 'warning' },
  signed: { label: 'Đã đủ chữ ký 2 bên', variant: 'success' },
  cancelled: { label: 'Đã hủy', variant: 'danger' },
};

interface AcceptanceRecordCardProps {
  acceptance: ProjectAcceptance;
  /** Mở sẵn khi mới tải trang (biên bản chờ ký, biên bản mới nhất); người dùng bấm thì theo người dùng. */
  defaultOpen: boolean;
  canSign: boolean;
  canSend: boolean;
  canCancel: boolean;
  isSendingLink: boolean;
  onSign: () => void;
  onSendLink: () => void;
  onCancel: () => void;
  onPlayVideo: (url: string) => void;
  /** Cửa của dự án theo id, để vẽ hình từng cửa trong biên bản. */
  positionById: Map<number, ProjectDoorPosition>;
  isPositionsLoading: boolean;
}

export function AcceptanceRecordCard({
  acceptance,
  defaultOpen,
  canSign,
  canSend,
  canCancel,
  isSendingLink,
  onSign,
  onSendLink,
  onCancel,
  onPlayVideo,
  positionById,
  isPositionsLoading,
}: AcceptanceRecordCardProps) {
  const [override, setOverride] = useState<boolean | null>(null);
  const isOpen = override ?? defaultOpen;
  const status = STATUS_MAP[acceptance.status];
  const items = acceptance.items ?? [];
  const failed = items.filter((it) => it.result === 'failed');
  const passed = items.filter((it) => it.result === 'passed');
  // Hình + mã từng cửa (cửa không đạt xếp trước); lý do / ghi chú đọc ở danh sách bên dưới
  const tiles = [...failed, ...passed];
  const noted = [...failed, ...passed.filter((it) => it.note)];
  const company = acceptance.signatures.find((s) => s.party === 'company');
  const customer = acceptance.signatures.find((s) => s.party === 'customer');
  const isAwaiting = acceptance.status === 'awaiting_customer';
  const bodyId = `acceptance-body-${acceptance.id}`;

  return (
    <section className="rounded-control border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
        <button
          type="button"
          onClick={() => setOverride(!isOpen)}
          aria-expanded={isOpen}
          aria-controls={bodyId}
          className="flex min-w-0 flex-1 basis-72 cursor-pointer flex-wrap items-center gap-x-2 gap-y-1 text-left"
        >
          <ChevronDown size={16} className={cn('flex-none text-slate-400 transition-transform', !isOpen && '-rotate-90')} />
          <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">{acceptance.code}</span>
          <Badge variant={status.variant}>{status.label}</Badge>
          {items.length > 0 ? (
            <>
              <Tag tone="green">{`${passed.length} Đạt`}</Tag>
              {failed.length > 0 && <Tag tone="red">{`${failed.length} Không đạt`}</Tag>}
            </>
          ) : (
            <Tag>{`${acceptance.positionCodes.length} cửa`}</Tag>
          )}
          <span className="text-xs tabular-nums text-slate-500">{new Date(acceptance.createdAt).toLocaleString('vi-VN')}</span>
        </button>

        <div className="flex flex-none flex-wrap items-center gap-1.5">
          <Tag tone={company ? 'green' : 'slate'}>{company ? 'Công ty đã ký' : 'Công ty chưa ký'}</Tag>
          <Tag tone={customer ? 'green' : 'amber'}>{customer ? 'Khách đã ký' : 'Khách chưa ký'}</Tag>
          {isAwaiting && canSign && (
            <Button size="xs" leftIcon={<PenLine size={12} />} onClick={onSign}>
              Khách ký tại chỗ
            </Button>
          )}
          {isAwaiting && canSend && (
            <Button size="xs" variant="outline" leftIcon={<Link2 size={12} />} loading={isSendingLink} onClick={onSendLink}>
              Gửi / sao chép link ký
            </Button>
          )}
          {isAwaiting && canCancel && (
            <Button size="xs" variant="ghost" leftIcon={<XCircle size={12} />} onClick={onCancel}>
              Hủy
            </Button>
          )}
        </div>
      </div>

      {isOpen && (
        <div id={bodyId} className="space-y-4 border-t border-slate-100 px-3 py-3">
          {items.length > 0 ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <h4 className="text-xs font-medium text-slate-500">{`Cửa nghiệm thu (${items.length})`}</h4>
                <div className="flex flex-wrap gap-2">
                  {tiles.map((item) => (
                    <AcceptanceDoorTile
                      key={item.positionId}
                      item={item}
                      position={positionById.get(item.positionId)}
                      isLoading={isPositionsLoading}
                    />
                  ))}
                </div>
              </div>
              {noted.length > 0 && (
                <ul className="divide-y divide-slate-100 rounded-control border border-slate-200">
                  {noted.map((item) => {
                    const isPassed = item.result === 'passed';
                    return (
                      <li key={item.positionId} className={cn('flex items-start gap-2 px-2.5 py-1.5 text-xs', !isPassed && 'bg-red-50/40')}>
                        {isPassed ? (
                          <CheckCircle2 size={14} className="mt-px flex-none text-emerald-600" />
                        ) : (
                          <XCircle size={14} className="mt-px flex-none text-red-600" />
                        )}
                        <p className="min-w-0 wrap-anywhere">
                          <span className="font-mono font-semibold text-slate-900">{item.positionCode}</span>
                          {item.note ? (
                            <span className={isPassed ? 'text-slate-600' : 'font-medium text-red-700'}> · {item.note}</span>
                          ) : (
                            <span className="text-red-700"> · Không đạt, chưa ghi lý do</span>
                          )}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-600">
              {acceptance.positionCodes.length} bộ cửa: {acceptance.positionCodes.join(', ')}
            </p>
          )}

          {acceptance.note && <p className="text-xs italic text-slate-500">Ghi chú biên bản: {acceptance.note}</p>}

          <div className="grid gap-4 border-t border-slate-100 pt-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <div className="space-y-1.5">
              <h4 className="text-xs font-medium text-slate-500">{`Ảnh / video thực tế (${acceptance.photos.length})`}</h4>
              <AcceptanceEvidence photos={acceptance.photos} onPlayVideo={onPlayVideo} />
            </div>
            <div className="space-y-1.5">
              <h4 className="text-xs font-medium text-slate-500">Chữ ký</h4>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(
                  [
                    { party: 'company', label: 'Đại diện công ty', signature: company },
                    { party: 'customer', label: 'Khách hàng', signature: customer },
                  ] as const
                ).map(({ party, label, signature }) =>
                  signature ? (
                    <div key={party} className="flex items-center gap-2 rounded-control border border-slate-200 px-2 py-1.5">
                      <img src={signature.signatureImage} alt={signature.signerName} className="h-10 w-20 flex-none object-contain" />
                      <div className="min-w-0 text-xs">
                        <div className="truncate font-semibold text-slate-800" title={signature.signerName}>
                          {signature.signerName}
                        </div>
                        <div className="text-slate-500">
                          {label} · {new Date(signature.signedAt).toLocaleDateString('vi-VN')}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div key={party} className="flex items-center rounded-control border border-dashed border-slate-300 px-3 py-3 text-xs text-slate-400">
                      {label}: chưa ký
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
