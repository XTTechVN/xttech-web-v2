'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Tag } from '@/components-remake';
import { getPlatformOrgAssistant, updatePlatformOrgAssistant } from '@/actions';
import { showErrorToast, showSuccessToast } from '@/utils';
import { ASSISTANT_NAME } from '@/config/assistant';
import type { PlatformAssistantBlockedReason } from '@/types';
import { AssistantSettings } from './assistant-settings';

const BLOCKED: Record<PlatformAssistantBlockedReason, string> = {
  not_standard: 'Doanh nghiệp quản trị nền tảng không dùng trợ lý.',
  inactive: 'Doanh nghiệp đang ngưng hoạt động nên không bật được.',
};

// Khối Trợ lý AI ở trang tổng quan: quản trị nền tảng bật/tắt cho từng doanh nghiệp, có hiệu lực ngay
export function AssistantBlock({ orgId, standard }: { orgId: number; standard: boolean }) {
  const qc = useQueryClient();
  const [consent, setConsent] = useState(false);
  const queryKey = ['platform-org-assistant', orgId];
  const status = useQuery({ queryKey, queryFn: () => getPlatformOrgAssistant(orgId), enabled: standard });
  const toggle = useMutation({
    mutationFn: (enabled: boolean) => updatePlatformOrgAssistant(orgId, { enabled, legalOk: enabled && consent }),
    onSuccess: (data) => {
      qc.setQueryData(queryKey, data);
      qc.invalidateQueries({ queryKey: ['platform-org-audit-recent', orgId] });
      setConsent(false);
      showSuccessToast(data.enabled ? `Đã bật ${ASSISTANT_NAME}` : `Đã tắt ${ASSISTANT_NAME}`);
    },
    onError: (e) => showErrorToast(e),
  });
  if (!standard) return null;
  const s = status.data;
  const needsConsent = !!s && !s.enabled && s.requiresConsent && !s.blockedReason;

  return (
    <section aria-labelledby="org-assistant" className="overflow-hidden rounded-block border border-slate-200/80 bg-white">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <h2 id="org-assistant" className="text-sm font-semibold text-slate-900">
          Trợ lý AI
        </h2>
        {s && <Tag tone={s.enabled ? 'green' : 'slate'}>{s.enabled ? 'Đang bật' : 'Đang tắt'}</Tag>}
      </div>
      <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-sm">
        {status.isLoading && <div className="h-16 animate-pulse bg-slate-50" aria-busy="true" />}
        {status.isError && (
          <div className="flex items-center justify-between gap-3">
            <p className="text-slate-500">Không tải được trạng thái.</p>
            <Button variant="outline" onClick={() => status.refetch()}>
              Thử lại
            </Button>
          </div>
        )}
        {s && (
          <>
            <p className="text-slate-500">
              {ASSISTANT_NAME} trả lời hướng dẫn, tra cứu và soạn phiếu để người dùng xác nhận. Tắt thì nút trợ lý ẩn khỏi doanh nghiệp này.
            </p>
            {!s.providerConfigured && (
              <p className="rounded-control bg-amber-50 px-3 py-2 text-amber-800">
                Máy chủ chưa có khóa AI: bật được nhưng người dùng chưa nhắn được.
              </p>
            )}
            {s.blockedReason && <p className="text-slate-500">{BLOCKED[s.blockedReason]}</p>}
            {needsConsent && (
              <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-control border border-slate-200 px-3 py-2">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="size-5 flex-none accent-primary" />
                <span className="text-slate-900">Doanh nghiệp này đã đồng ý cho xử lý dữ liệu qua dịch vụ AI (Google).</span>
              </label>
            )}
            {s.enabled ? (
              <Button variant="outline" className="self-end" loading={toggle.isPending} onClick={() => toggle.mutate(false)}>
                Tắt trợ lý
              </Button>
            ) : (
              !s.blockedReason && (
                <Button className="self-end" loading={toggle.isPending} disabled={needsConsent && !consent} onClick={() => toggle.mutate(true)}>
                  Bật trợ lý
                </Button>
              )
            )}
          </>
        )}
      </div>
      {s && <AssistantSettings key={orgId} orgId={orgId} status={s} />}
    </section>
  );
}
