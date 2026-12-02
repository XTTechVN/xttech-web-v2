'use client';

import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import {
  Button,
  ConfirmDelete,
  DataTable,
  FilterDrawer,
  IconAction,
  SearchField,
  TabState,
  Tag,
  type Column,
} from '@/components-remake';
import { deleteAutoPostingTemplate } from '@/actions';
import { ACCOUNTING_REGIME_MAP, FINANCE_BADGE_TONE_MAP, VOUCHER_TYPE_MAP } from '@/config/finance';
import { useCan } from '@/hooks';
import type { AutoPostingTemplate } from '@/types';
import { includesSearchText, showErrorToast, showSuccessToast } from '@/utils';
import { TEMPLATE_FILTER_GROUPS, TEMPLATE_INVOICE_DEFAULT_MAP } from './settings.constants';

interface TemplatesSectionProps {
  templates: AutoPostingTemplate[];
  onRefreshMaster: () => Promise<void> | void;
  onCreateAutoPosting: () => void;
  onEditAutoPosting: (template: AutoPostingTemplate) => void;
}

const entryText = (t: AutoPostingTemplate) =>
  `Nợ ${t.debitAccountCode || t.debitAccountId} / Có ${t.creditAccountCode || t.creditAccountId}`;

function TypeTag({ template }: { template: AutoPostingTemplate }) {
  const meta = VOUCHER_TYPE_MAP[template.voucherType];
  return (
    <Tag tone={meta ? FINANCE_BADGE_TONE_MAP[meta.variant] : 'slate'}>
      {meta?.shortLabel || template.voucherType}
    </Tag>
  );
}

function RegimeTag({ template }: { template: AutoPostingTemplate }) {
  const meta = ACCOUNTING_REGIME_MAP[template.regime];
  return (
    <Tag tone={meta ? FINANCE_BADGE_TONE_MAP[meta.variant] : 'slate'}>
      {meta?.shortLabel || template.regime}
    </Tag>
  );
}

function InvoiceTag({ template }: { template: AutoPostingTemplate }) {
  const meta = TEMPLATE_INVOICE_DEFAULT_MAP[template.defaultHasValidInvoice ? 'true' : 'false'];
  return <Tag tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>{meta.label}</Tag>;
}

function WorkshopTag({ template }: { template: AutoPostingTemplate }) {
  return (
    <Tag tone={template.workshopVisible ? 'green' : 'slate'}>{template.workshopVisible ? 'Hiện' : 'Ẩn'}</Tag>
  );
}

export function TemplatesSection({
  templates,
  onRefreshMaster,
  onCreateAutoPosting,
  onEditAutoPosting,
}: TemplatesSectionProps) {
  const canManage = useCan().can('finance_setting:manage');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<Record<string, string>>({});
  const voucherTypeFilter = filters.voucherType || undefined;
  const regimeFilter = filters.regime || undefined;
  const workshopFilter = filters.workshop || undefined;
  const [deletingItem, setDeletingItem] = useState<AutoPostingTemplate | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(
    () =>
      templates.filter((t) => {
        if (
          search.trim() &&
          !includesSearchText(t.code, search) &&
          !includesSearchText(t.name, search) &&
          !includesSearchText(t.debitAccountCode, search) &&
          !includesSearchText(t.creditAccountCode, search)
        ) {
          return false;
        }
        if (voucherTypeFilter && t.voucherType !== voucherTypeFilter) return false;
        if (regimeFilter && t.regime !== regimeFilter) return false;
        if (workshopFilter !== undefined && t.workshopVisible !== (workshopFilter === 'true')) {
          return false;
        }
        return true;
      }),
    [templates, search, voucherTypeFilter, regimeFilter, workshopFilter],
  );

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setDeleting(true);
    try {
      await deleteAutoPostingTemplate(deletingItem.id);
      showSuccessToast(`Đã xóa mẫu định khoản ${deletingItem.code}`);
      setDeletingItem(null);
      await onRefreshMaster();
    } catch (err) {
      showErrorToast(err, 'Không thể xóa mẫu định khoản');
    } finally {
      setDeleting(false);
    }
  };

  const columns: Column<AutoPostingTemplate>[] = [
    {
      key: 'name',
      header: 'Mã / Tên nghiệp vụ',
      render: (t) => (
        <div className="flex flex-col">
          <span className="truncate font-mono font-bold text-primary">{t.code}</span>
          <span className="truncate font-semibold text-slate-900" title={t.name}>
            {t.name}
          </span>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Loại CT / Chế độ',
      colClassName: 'w-[12%]',
      className: 'px-2',
      render: (t) => (
        <div className="flex flex-col items-start gap-1">
          <TypeTag template={t} />
          <RegimeTag template={t} />
        </div>
      ),
    },
    {
      key: 'entry',
      header: 'Định khoản (Nợ / Có)',
      colClassName: 'w-[16%]',
      className: 'px-2 font-mono font-semibold text-slate-800',
      render: entryText,
    },
    {
      key: 'costItem',
      header: 'Khoản mục',
      wide: true,
      colClassName: 'w-[13%]',
      className: 'px-2',
      render: (t) => <span className="line-clamp-2">{t.defaultCostItemName || '---'}</span>,
    },
    {
      key: 'invoice',
      header: 'Hóa đơn mặc định',
      wide: true,
      colClassName: 'w-[14%]',
      className: 'px-2',
      render: (t) => <InvoiceTag template={t} />,
    },
    {
      key: 'workshop',
      header: 'Hiện ở Xưởng',
      wide: true,
      colClassName: 'w-[8%]',
      className: 'px-2 text-center',
      render: (t) => <WorkshopTag template={t} />,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      colClassName: 'w-[9%]',
      className: 'px-2 text-right',
      render: (t) => (
        <div className="ml-auto flex w-max justify-end" onClick={(e) => e.stopPropagation()}>
          {canManage && (
            <>
              <IconAction label="Sửa mẫu" onClick={() => onEditAutoPosting(t)}>
                <Edit3 size={16} />
              </IconAction>
              <IconAction label="Xóa mẫu" danger onClick={() => setDeletingItem(t)}>
                <Trash2 size={16} />
              </IconAction>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <SearchField
            label="Tìm mẫu định khoản"
            placeholder="Tìm mã mẫu, tên nghiệp vụ, TK Nợ/Có..."
            value={search}
            onChange={setSearch}
          />
          <FilterDrawer groups={TEMPLATE_FILTER_GROUPS} value={filters} onChange={setFilters} />
        </div>
        {canManage && (
          <Button icon={<Plus size={16} />} onClick={onCreateAutoPosting}>
            Thêm mẫu định khoản
          </Button>
        )}
      </div>

      <TabState loading={false} empty={filtered.length === 0} emptyText="Không có mẫu định khoản nào phù hợp.">
        <DataTable
          caption="Mẫu định khoản nhanh"
          rows={filtered}
          rowKey={(t) => t.id}
          columns={columns}
          tableClassName="min-w-[60rem] xl:min-w-[72rem]"
          card={(t) => (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-sm font-bold text-primary">{t.code}</span>
                <WorkshopTag template={t} />
              </div>
              <div className="text-sm font-medium text-slate-800 [overflow-wrap:anywhere]">{t.name}</div>
              <div className="flex flex-wrap gap-1">
                <TypeTag template={t} />
                <RegimeTag template={t} />
                <InvoiceTag template={t} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-1.5 text-xs text-slate-500">
                <span className="font-mono font-semibold text-slate-800">{entryText(t)}</span>
                <span>{t.defaultCostItemName || '---'}</span>
              </div>
            </div>
          )}
          cardActions={
            canManage
              ? (t) => (
                  <>
                    <Button variant="outline" icon={<Edit3 size={16} />} onClick={() => onEditAutoPosting(t)}>
                      Sửa
                    </Button>
                    <Button variant="danger" icon={<Trash2 size={16} />} onClick={() => setDeletingItem(t)}>
                      Xóa
                    </Button>
                  </>
                )
              : undefined
          }
          footer={{
            cells: { name: `Tổng cộng ${filtered.length} mẫu định khoản nhanh` },
            card: `Tổng cộng ${filtered.length} mẫu định khoản nhanh`,
          }}
        />
      </TabState>

      <ConfirmDelete
        isOpen={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        title="Xóa mẫu định khoản nhanh"
        pending={deleting}
        onConfirm={handleConfirmDelete}
      >
        Xác nhận xóa mẫu <strong>{deletingItem?.name}</strong> ({deletingItem?.code})?
      </ConfirmDelete>
    </div>
  );
}
