'use client';

import React, { useMemo, useState } from 'react';
import { BarChart3, ClipboardList, FileText, Lock, Wallet } from 'lucide-react';
import { AccessDenied } from '@/components/access-denied';
import { MissingColorPriceBanner } from '@/components/quotation';
import { Skeleton, Tabs } from '@/components';
import { useCan } from '@/hooks';
import type { QuotationDoorItemSnapshot } from '@/types';
import { QuotationApprovalBar } from './components/quotation-approval-bar';
import { QuotationConfigTab } from './components/quotation-config-tab';
import { QuotationDoorsTable } from './components/quotation-doors-table';
import { QuotationFirstSaveDialog } from './components/quotation-first-save-dialog';
import { QuotationLockedPanel } from './components/quotation-locked-panel';
import { QuotationMaterialAnalysisSection } from './components/quotation-material-analysis-section';
import { QuotationPreviewTab } from './components/quotation-preview-tab';
import { QuotationStatusBanner } from './components/quotation-status-banner';
import { QuotationSummaryCards } from './components/quotation-summary-cards';
import { QuotationTechnicalSheetsTab } from './components/quotation-technical-sheets-tab';
import { useCanViewQuotationCost } from './hooks/use-can-view-quotation-cost';
import { useProjectQuotation } from './hooks/use-project-quotation';
import { useQuotationForm } from './hooks/use-quotation-form';
import { useQuotationPriceDrafts } from './hooks/use-quotation-price-drafts';
import { useQuotationSaveLock } from './hooks/use-quotation-save-lock';

interface ProjectQuotationsPricingProps {
  projectId: number;
}

type PricingTabKey = 'config' | 'analysis' | 'technical_sheets' | 'sheet';

const PRICING_TABS: { value: PricingTabKey; label: string; icon: React.ReactNode }[] = [
  { value: 'config', label: 'Cấu thành giá', icon: <Wallet size={15} /> },
  { value: 'analysis', label: 'Chi tiết từng bộ cửa', icon: <BarChart3 size={15} /> },
  { value: 'technical_sheets', label: 'Hồ sơ kỹ thuật cửa', icon: <ClipboardList size={15} /> },
  { value: 'sheet', label: 'Xem trước báo giá', icon: <FileText size={15} /> },
];

const EMPTY_ITEMS: QuotationDoorItemSnapshot[] = [];
// Hai tab bị khóa khi vượt số lần lưu báo giá của gói
const LOCKABLE_TABS: PricingTabKey[] = ['analysis', 'technical_sheets'];

export function ProjectQuotationsPricing({ projectId }: ProjectQuotationsPricingProps) {
  const [selectedTab, setSelectedTab] = useState<string>('config');
  const api = useProjectQuotation(projectId);
  const { quotation, isEditable } = api;
  const lock = useQuotationSaveLock(projectId, quotation?.isDetailLocked);
  const [isConfirmingFirstSave, setConfirmingFirstSave] = useState(false);
  const { can } = useCan();
  const canUpdate = can('quotation:update');
  const canEditPrice = can('quotation:edit_price');
  const canCreate = can('quotation:create');
  const canRead = can('quotation:read');
  const canViewFullCost = useCanViewQuotationCost();
  // Quyền xem từng tab (khớp ma trận quyền; BE vẫn là chốt chặn cuối)
  const tabVisible: Record<PricingTabKey, boolean> = {
    config: canCreate || canUpdate,
    analysis: canCreate || canUpdate || canEditPrice,
    technical_sheets: canRead,
    sheet: canRead && can('quotation:export'),
  };
  const visibleTabs = PRICING_TABS.filter((tab) => tabVisible[tab.value]).map((tab) =>
    lock.isDetailLocked && LOCKABLE_TABS.includes(tab.value) ? { ...tab, icon: <Lock size={15} /> } : tab,
  );
  // Tab mặc định = tab đầu tiên được thấy; tab đang chọn mất quyền thì quay về tab đầu
  const activeTab = visibleTabs.some((tab) => tab.value === selectedTab) ? selectedTab : visibleTabs[0]?.value;
  const canSave = quotation && isEditable ? canUpdate : can('quotation:create');

  const items = useMemo(
    () => (Array.isArray(quotation?.snapshotItems) ? quotation.snapshotItems : EMPTY_ITEMS),
    [quotation?.snapshotItems],
  );
  const isSeparated = quotation?.accessoryMode === 'separated';
  const drafts = useQuotationPriceDrafts(items, isSeparated, quotation?.vatPercent);
  const manualPricePayload = useMemo(
    () => (quotation ? drafts.buildPayload() : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [quotation, items, isSeparated, drafts.changedCount, drafts.totalDrafts, drafts.doorTotalDrafts, drafts.accDrafts],
  );
  const form = useQuotationForm(projectId, quotation, manualPricePayload, canViewFullCost);
  const isLocked = quotation?.isLocked ?? false;
  // Giá bán sửa được khi có update hoặc edit_price; chỉ người xem đủ giá vốn (khớp BE) mới thấy cột vốn và cấu thành sản xuất
  const isPriceReadOnly = !isEditable || !(canUpdate || canEditPrice);
  const onSavePrices = () => api.savePrices(drafts.buildPayload(), { onSuccess: drafts.resetDrafts });

  const saveConfig = () => {
    const manualPrices = quotation ? drafts.buildPayload() : {};
    api.saveQuotation(
      {
        config: { ...form.request, ...manualPrices },
        name: form.name.trim(),
        note: form.note.trim(),
      },
      { onSuccess: drafts.resetDrafts },
    );
  };

  // Lần lập đầu tiên sẽ khóa thông tin dự án: hỏi lại trước khi lưu
  const onSaveConfig = () => {
    if (!quotation && lock.isFirstSave) setConfirmingFirstSave(true);
    else saveConfig();
  };
  const isLockableTab = LOCKABLE_TABS.some((tab) => tab === activeTab);

  if (api.isLoading) return <Skeleton className="h-64 w-full" />;
  if (visibleTabs.length === 0) return <AccessDenied />;

  return (
    <div className="space-y-4">
      {quotation && (
        <>
          <QuotationApprovalBar projectId={projectId} quotation={quotation} />
          <QuotationStatusBanner
            quotation={quotation}
            isSyncing={api.isSyncing}
            onSync={canUpdate ? () => api.syncQuotation() : undefined}
          />
          {/* Tab cấu thành giá và phân tích vật tư có banner theo số liệu tính mới của riêng tab */}
          {activeTab !== 'config' && !(activeTab === 'analysis' && canViewFullCost && !lock.isDetailLocked) && (
            <MissingColorPriceBanner {...quotation} />
          )}
          <QuotationSummaryCards quotation={quotation} saveLock={lock.saveLock} />
        </>
      )}

      <Tabs tabs={visibleTabs} activeTab={activeTab ?? ''} onChange={setSelectedTab} size="sm" />

      {activeTab === 'config' && (
        <QuotationConfigTab
          form={form}
          floors={api.floors}
          isReadOnly={isLocked || !canSave}
          isScopeLocked={!!quotation && !isEditable}
          canViewFullCost={canViewFullCost}
          saveLabel={!quotation ? 'Lập báo giá' : isEditable ? 'Cập nhật báo giá' : 'Lập phiên bản mới'}
          isSaving={api.isSaving}
          canSave={canSave}
          isSaveDisabled={isLocked || !form.name.trim() || form.isMissingFloors || lock.isProjectLoading}
          saveLock={lock.saveLock}
          onSave={onSaveConfig}
        />
      )}

      {isLockableTab && lock.isLoading && <Skeleton className="h-[420px] w-full rounded-block" />}

      {isLockableTab && !lock.isLoading && lock.isDetailLocked && (
        <QuotationLockedPanel saveCount={lock.saveLock?.saveCount} saveLimit={lock.saveLock?.saveLimit} />
      )}

      {activeTab === 'analysis' &&
        !lock.isLoading &&
        !lock.isDetailLocked &&
        (quotation ? (
          <div className="space-y-4">
            <QuotationDoorsTable
              hideCost={!canViewFullCost}
              items={items}
              isSeparated={isSeparated}
              isLocked={isPriceReadOnly}
              isSaving={api.isSavingPrices}
              drafts={drafts}
              onSave={onSavePrices}
            />
            {canViewFullCost && (
              <QuotationMaterialAnalysisSection
                projectId={projectId}
                quotationId={quotation.id}
              />
            )}
          </div>
        ) : (
          <div className="bg-white rounded-control border border-slate-200/60 p-8 text-center text-xs text-slate-400">
            Dự án chưa có báo giá. Hãy lập báo giá ở tab &quot;Cấu thành giá&quot;.
          </div>
        ))}

      {activeTab === 'technical_sheets' && !lock.isLoading && !lock.isDetailLocked && (
        <QuotationTechnicalSheetsTab projectId={projectId} floors={api.floors} />
      )}

      {activeTab === 'sheet' &&
        (quotation ? (
          <QuotationPreviewTab
            projectId={projectId}
            quotationId={quotation.id}
            initialMode={quotation.accessoryMode}
          />
        ) : (
          <div className="bg-white rounded-control border border-slate-200/60 p-8 text-center text-xs text-slate-400">
            Dự án chưa có báo giá. Hãy lập báo giá ở tab &quot;Cấu thành giá&quot;.
          </div>
        ))}

      <QuotationFirstSaveDialog
        isOpen={isConfirmingFirstSave}
        project={lock.project}
        onClose={() => setConfirmingFirstSave(false)}
        onConfirm={() => {
          setConfirmingFirstSave(false);
          saveConfig();
        }}
      />
    </div>
  );
}
