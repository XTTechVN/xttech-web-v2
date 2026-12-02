'use client';

import React from 'react';
import { Download, Eye, FileCode2 } from 'lucide-react';
import { Button, DataTable, Tag, type Column } from '@/components-remake';
import { FINANCE_BADGE_TONE_MAP, STATUTORY_FILING_STATUS_MAP } from '@/config/finance';
import type { StatutoryFiling } from '@/types';

export interface ExportHistoryTableProps {
  filings: StatutoryFiling[];
  busyKey: string | null;
  canExportStatutory: boolean;
  getXmlBlockReason: (filing: StatutoryFiling) => string | null;
  onDownloadExcel: (filing: StatutoryFiling) => Promise<void> | void;
  onExportXml: (filing: StatutoryFiling) => Promise<void> | void;
  onPreviewXml: (filing: StatutoryFiling) => void;
}

function KindTag({ filing }: { filing: StatutoryFiling }) {
  return filing.declarationKind === 'supplemental' ? (
    <Tag tone="amber">{`Bổ sung lần ${filing.supplementalSeq}`}</Tag>
  ) : (
    <Tag>Lần đầu</Tag>
  );
}

function StatusTag({ filing }: { filing: StatutoryFiling }) {
  const meta = STATUTORY_FILING_STATUS_MAP[filing.status] || STATUTORY_FILING_STATUS_MAP.draft;
  return <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.shortLabel || meta.label}</Tag>;
}

const shaText = (f: StatutoryFiling) =>
  f.exportSha256 ? `${f.exportSha256.slice(0, 16)}...` : 'Chưa xuất';

export function ExportHistoryTable({
  filings,
  busyKey,
  canExportStatutory,
  getXmlBlockReason,
  onDownloadExcel,
  onExportXml,
  onPreviewXml,
}: ExportHistoryTableProps) {
  const renderActions = (f: StatutoryFiling) => {
    const xmlBlockReason = getXmlBlockReason(f);
    return (
      <>
        <Button
          variant="outline"
          disabled={!canExportStatutory}
          onClick={() => onDownloadExcel(f)}
          icon={<Download size={16} />}
        >
          Excel
        </Button>
        <Button variant="outline" onClick={() => onPreviewXml(f)} icon={<Eye size={16} />}>
          Xem trước XML
        </Button>
        <Button
          disabled={Boolean(xmlBlockReason)}
          title={xmlBlockReason || 'Xuất file XML chuẩn HTKK'}
          loading={busyKey === `xml-${f.id}`}
          onClick={() => onExportXml(f)}
          icon={<FileCode2 size={16} />}
        >
          Xuất XML HTKK
        </Button>
      </>
    );
  };

  const columns: Column<StatutoryFiling>[] = [
    {
      key: 'form',
      header: 'Mẫu biểu & Lần khai',
      colClassName: 'w-[15%]',
      render: (f) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-bold text-slate-900">{f.formCode}</span>
          <KindTag filing={f} />
        </div>
      ),
    },
    {
      key: 'circular',
      header: 'Thông tư / HTKK',
      colClassName: 'w-[16%]',
      className: 'font-mono',
      render: (f) => `${f.circularCode} (HTKK ${f.targetHtkkVersion})`,
    },
    { key: 'status', header: 'Trạng thái', colClassName: 'w-[10%]', render: (f) => <StatusTag filing={f} /> },
    {
      key: 'sha',
      header: 'Snapshot SHA-256',
      colClassName: 'w-[16%]',
      className: 'break-all font-mono text-xs text-slate-500',
      render: shaText,
    },
    {
      key: 'actions',
      header: 'Kết xuất Excel / XML HTKK',
      render: (f) => <div className="flex flex-wrap items-center justify-end gap-2">{renderActions(f)}</div>,
    },
  ];

  return (
    <DataTable
      caption="Lịch sử bản xuất tờ khai và báo cáo tài chính"
      rows={filings}
      rowKey={(f) => f.id}
      columns={columns}
      tableClassName="min-w-[64rem]"
      card={(f) => (
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold text-slate-900">{f.formCode}</span>
              <KindTag filing={f} />
            </div>
            <StatusTag filing={f} />
          </div>
          <div className="font-mono text-xs text-slate-600">
            {f.circularCode} (HTKK {f.targetHtkkVersion})
          </div>
          <div className="font-mono text-xs text-slate-500">{shaText(f)}</div>
        </div>
      )}
      cardActions={renderActions}
    />
  );
}
