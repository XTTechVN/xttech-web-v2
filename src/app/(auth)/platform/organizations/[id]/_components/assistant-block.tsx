'use client';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Drawer, Tag } from '@/components-remake';
import { getPlatformOrgAssistant, updatePlatformOrgAssistant } from '@/actions';
import { showErrorToast, showSuccessToast } from '@/utils';
import { ASSISTANT_NAME } from '@/config/assistant';
import type { PlatformAssistantBlockedReason } from '@/types';
import { AssistantSettings } from './assistant-settings';
import { SettingRow } from './setting-row';

const BLOCKED: Record<PlatformAssistantBlockedReason, string> = {
  not_standard: 'Doanh nghiệp quản trị nền tảng không dùng trợ lý.',
  inactive: 'Doanh nghiệp đang ngưng hoạt động nên không bật được.',
};

// Khung trợ lý: bật/tắt (có hiệu lực ngay) và các nhóm chức năng đang bật; số liệu nằm ở hàng ô phía trên
export function AssistantBlock({ orgId }: { orgId: number }) {
  const qc = useQueryClient();
  const [consent, setConsent] = useState(false);
  const [editing, setEditing] = useState(false);
  const queryKey = ['platform-org-assistant', orgId];
  const status = useQuery({ queryKey, queryFn: () => getPlatformOrgAssistant(orgId) });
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
  const s = status.data;
  const needsConsent = !!s && !s.enabled && s.requiresConsent && !s.blockedReason;
  const off = s ? s.modules.filter((m) => m.lockedOff || s.disabledModules.includes(m.key)).length : 0;
  const close = () => setEditing(false);

  return (
    <section aria-labelledby="org-assistant" className="divide-y divide-slate-100 rounded-block border border-slate-200/80 bg-white">
      <div className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
        <div className="flex min-w-0 items-center gap-2" title={`${ASSISTANT_NAME} trả lời hướng dẫn, tra cứu và soạn phiếu. Tắt thì nút trợ lý ẩn khỏi doanh nghiệp này.`}>
          <h2 id="org-assistant" className="text-sm font-semibold text-slate-900">
            Trợ lý AI
          </h2>
          {s && <Tag tone={s.enabled ? 'green' : 'slate'}>{s.enabled ? 'Đang bật' : 'Đang tắt'}</Tag>}
        </div>
        {s?.enabled && (
          <Button variant="outline" loading={toggle.isPending} onClick={() => toggle.mutate(false)}>
            Tắt trợ lý
          </Button>
        )}
        {s && !s.enabled && !s.blockedReason && (
          <Button loading={toggle.isPending} disabled={needsConsent && !consent} onClick={() => toggle.mutate(true)}>
            Bật trợ lý
          </Button>
        )}
      </div>
      {status.isLoading && <div className="h-16 animate-pulse bg-slate-50" aria-busy="true" />}
      {status.isError && <SettingRow label="Trạng thái" value="Không tải được" action={<Button variant="outline" onClick={() => status.refetch()}>Thử lại</Button>} />}
      {needsConsent && (
        <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2 text-sm text-slate-900">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="size-5 flex-none accent-primary" />
          Doanh nghiệp đã đồng ý cho xử lý dữ liệu qua dịch vụ AI (Google)
        </label>
      )}
      {s?.blockedReason && <p className="px-4 py-3 text-sm text-slate-500">{BLOCKED[s.blockedReason]}</p>}
      {s && !s.providerConfigured && <p className="bg-amber-50 px-4 py-2 text-sm text-amber-800">Máy chủ chưa có khóa AI: người dùng chưa nhắn được.</p>}
      {s && (
        <div className="px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs tabular-nums text-slate-500">
              Nhóm chức năng {s.modules.length - off} / {s.modules.length}
            </p>
            <button type="button" onClick={() => setEditing(true)} className="-my-2 -mr-2 min-h-11 cursor-pointer rounded-control px-2 text-xs font-medium text-primary hover:bg-slate-50">
              Chỉnh
            </button>
          </div>
          <ul className="mt-2 grid grid-cols-2 gap-x-4">
            {s.modules.map((m) => {
              const on = !m.lockedOff && !s.disabledModules.includes(m.key);
              return (
                <li key={m.key} title={`${m.label} · ${on ? 'đang bật' : 'đang tắt'}`} className="flex min-h-8 min-w-0 items-center gap-2 text-sm">
                  <span aria-hidden="true" className={`size-2 flex-none rounded-full ${on ? 'bg-primary' : 'bg-slate-200'}`} />
                  <span className={`min-w-0 ${on ? 'text-slate-700' : 'text-slate-400 line-through'}`}>{m.label}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <Drawer isOpen={editing} onClose={close} label="Nhóm chức năng và ngân sách">
        {editing && s && <AssistantSettings orgId={orgId} status={s} onClose={close} />}
      </Drawer>
    </section>
  );
}
