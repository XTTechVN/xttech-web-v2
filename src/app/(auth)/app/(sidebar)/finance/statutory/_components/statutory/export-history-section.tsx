'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { History, ShieldCheck } from 'lucide-react';
import { Alert, Switch } from '@/components';
import { ConfirmDelete, TabState } from '@/components-remake';
import { getStatutoryFormConfigs, updateStatutoryFormConfig } from '@/actions';
import { useCan } from '@/hooks';
import type {
  StatutoryFiling,
  StatutoryFormConfig,
} from '@/types';
import { showErrorToast, showSuccessToast } from '@/utils';
import { ExportHistoryTable } from './export-history-table';

const XmlPreviewDrawer = dynamic(
  () => import('./xml-preview-drawer').then((m) => m.XmlPreviewDrawer),
  { ssr: false },
);

export interface ExportHistorySectionProps {
  filings: StatutoryFiling[];
  busyKey: string | null;
  onDownloadExcel: (filing: StatutoryFiling) => Promise<void> | void;
  onExportXml: (filing: StatutoryFiling) => Promise<void> | void;
}

function getXmlBlockReason(
  filing: StatutoryFiling,
  cfg: StatutoryFormConfig | undefined,
  canExportStatutory: boolean,
): string | null {
  if (!canExportStatutory) return 'Bạn không có quyền xuất hồ sơ BCTC / XML.';
  if (!cfg?.xmlExportEnabled) return 'Chưa bật công tắc Xuất XML cho mẫu biểu này.';
  if (filing.status === 'stale') return 'Tờ khai đã lỗi thời (Stale), cần tính lại.';
  if (!['approved', 'exported', 'filed'].includes(filing.status)) {
    return 'Cần duyệt tờ khai trước khi xuất XML HTKK.';
  }
  if (
    filing.formCode === '05_KK_TNCN' &&
    filing.reconciliations.some((r) => r.gateCode === 'RC-06' && r.status !== 'passed')
  ) {
    return 'Chặn cứng: Cổng đối chiếu RC-06 (05/KK-TNCN ↔ TK 334/3335) chưa khớp.';
  }
  return null;
}

export function ExportHistorySection({
  filings,
  busyKey,
  onDownloadExcel,
  onExportXml,
}: ExportHistorySectionProps) {
  const queryClient = useQueryClient();
  const [updatingCode, setUpdatingCode] = useState<string | null>(null);
  const [confirmXmlCfg, setConfirmXmlCfg] = useState<StatutoryFormConfig | null>(null);
  const [previewFiling, setPreviewFiling] = useState<StatutoryFiling | null>(null);
  const { can } = useCan();
  const canExportStatutory = can('finance_statutory:export');
  const canEditConfigs = can('finance_form_config:manage');

  const { data: configs = [] } = useQuery({
    queryKey: ['finance', 'statutory', 'form-configs'],
    queryFn: getStatutoryFormConfigs,
  });

  const findConfig = (f: StatutoryFiling) =>
    configs.find((c) => c.formCode === f.formCode && c.circularCode === f.circularCode);

  const handleToggleConfig = async (
    cfg: StatutoryFormConfig,
    field: 'excelExportEnabled' | 'xmlExportEnabled',
  ) => {
    setUpdatingCode(`${cfg.formCode}-${cfg.circularCode}`);
    try {
      await updateStatutoryFormConfig(cfg.formCode, {
        circularCode: cfg.circularCode,
        [field]: !cfg[field],
      });
      await queryClient.invalidateQueries({ queryKey: ['finance', 'statutory'] });
      showSuccessToast(`Đã cập nhật cấu hình ${cfg.formCode} (${cfg.circularCode})`);
      setConfirmXmlCfg(null);
    } catch (err) {
      showErrorToast(err, 'Không thể cập nhật cấu hình mẫu biểu');
    } finally {
      setUpdatingCode(null);
    }
  };

  const previewBlockReason = previewFiling
    ? getXmlBlockReason(previewFiling, findConfig(previewFiling), canExportStatutory)
    : null;

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <History size={16} className="text-primary" />
          <span>Lịch sử bản xuất, XML HTKK &amp; Mã kiểm toàn vẹn (SHA-256)</span>
        </h3>
        <TabState
          loading={false}
          empty={filings.length === 0}
          emptyText="Chưa có tờ khai hoặc BCTC nào trong kỳ được tính toán."
        >
          <ExportHistoryTable
            filings={filings}
            busyKey={busyKey}
            canExportStatutory={canExportStatutory}
            getXmlBlockReason={(f) => getXmlBlockReason(f, findConfig(f), canExportStatutory)}
            onDownloadExcel={onDownloadExcel}
            onExportXml={onExportXml}
            onPreviewXml={setPreviewFiling}
          />
        </TabState>
      </section>

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <ShieldCheck size={16} className="text-primary" />
          <span>Mở khóa Kết xuất Excel &amp; XML HTKK (cấu hình dùng chung cho mọi doanh nghiệp)</span>
        </h3>

        {!canEditConfigs && (
          <Alert variant="info" title="Cấu hình kết xuất do quản trị nền tảng quản lý">
            Các mẫu biểu dùng chung cho mọi doanh nghiệp; bạn chỉ xem được trạng thái, không tự bật hay tắt.
          </Alert>
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {configs.map((cfg) => (
            <div
              key={cfg.id}
              className="flex flex-col gap-3 rounded-block border border-slate-200/80 bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <div className="text-sm font-bold text-slate-900">{cfg.formCode} — {cfg.circularCode}</div>
                <div className="text-xs text-slate-500">
                  Hiệu lực từ {cfg.effectiveFrom} • HTKK {cfg.targetHtkkVersion}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Switch
                  label="Excel"
                  checked={cfg.excelExportEnabled}
                  disabled={!canEditConfigs || updatingCode === `${cfg.formCode}-${cfg.circularCode}`}
                  onChange={() => handleToggleConfig(cfg, 'excelExportEnabled')}
                />
                <Switch
                  label="XML HTKK"
                  checked={cfg.xmlExportEnabled}
                  disabled={!canEditConfigs || updatingCode === `${cfg.formCode}-${cfg.circularCode}`}
                  onChange={() => {
                    if (!cfg.xmlExportEnabled) {
                      setConfirmXmlCfg(cfg);
                    } else {
                      void handleToggleConfig(cfg, 'xmlExportEnabled');
                    }
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <ConfirmDelete
        isOpen={Boolean(confirmXmlCfg)}
        onClose={() => setConfirmXmlCfg(null)}
        tone="primary"
        warning=""
        confirmLabel="Xác nhận bật Xuất XML HTKK"
        title={`Mở khóa Xuất XML HTKK cho ${confirmXmlCfg?.formCode || ''}`}
        pending={Boolean(updatingCode)}
        onConfirm={() => {
          if (confirmXmlCfg) void handleToggleConfig(confirmXmlCfg, 'xmlExportEnabled');
        }}
      >
        Lưu ý: thay đổi này áp dụng cho MỌI doanh nghiệp. Hãy đảm bảo đã kiểm thử nạp thử nghiệm file XML mẫu trên phần mềm HTKK (5.8.4) khớp toàn bộ thẻ chỉ tiêu trước khi kích hoạt xuất chính thức.
      </ConfirmDelete>

      <XmlPreviewDrawer
        isOpen={Boolean(previewFiling)}
        filingId={previewFiling?.id ?? null}
        canDownloadXml={previewBlockReason === null}
        downloadBlockedReason={previewBlockReason}
        onClose={() => setPreviewFiling(null)}
      />
    </div>
  );
}
