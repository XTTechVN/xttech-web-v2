'use client';

import React, { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { ClipboardList } from 'lucide-react';
import toast from 'react-hot-toast';
import { getProject, getTechnicalSheetShareLink } from '@/actions';
import { TECHNICAL_SHEET_SHARE_DAYS } from '@/config';
import { Skeleton } from '@/components';
import type { ProjectFloor } from '@/types';
import {
  ProductionSheetCard,
  filterTechnicalSheets,
  printProductionSheets,
  type FulfillmentFilter,
} from '@/components/technical-sheets';
import { useTechnicalSheets } from '../hooks/use-technical-sheets';
import { QuotationTechnicalSheetsToolbar } from './quotation-technical-sheets-toolbar';

const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

const getShareErrorMessage = (error: unknown): string =>
  axios.isAxiosError(error)
    ? (error.response?.data?.details?.message ?? 'Không thể tạo link chia sẻ. Vui lòng thử lại.')
    : 'Không thể tạo link chia sẻ. Vui lòng thử lại.';

interface QuotationTechnicalSheetsTabProps {
  projectId: number;
  designOptionId: number | null;
  floors: ProjectFloor[];
}

export function QuotationTechnicalSheetsTab({
  projectId,
  designOptionId,
  floors,
}: QuotationTechnicalSheetsTabProps) {
  const [floorId, setFloorId] = useState<number | 'all'>('all');
  const [fulfillmentFilter, setFulfillmentFilter] = useState<FulfillmentFilter>('all');
  const [selectedPositionId, setSelectedPositionId] = useState<number | 'all'>('all');
  const [isPrinting, setIsPrinting] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const printAreaRef = useRef<HTMLDivElement>(null);

  const { sheets, isLoading, isError } = useTechnicalSheets(projectId, designOptionId);
  const { data: project } = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => getProject(projectId),
    enabled: Boolean(projectId),
  });

  const selectableSheets = useMemo(
    () => filterTechnicalSheets(sheets, floorId, fulfillmentFilter),
    [sheets, floorId, fulfillmentFilter],
  );

  const effectivePositionId: number | 'all' =
    selectedPositionId !== 'all' &&
    selectableSheets.some((item) => item.positionId === selectedPositionId)
      ? selectedPositionId
      : 'all';

  const displayedSheets = useMemo(
    () =>
      effectivePositionId === 'all'
        ? selectableSheets
        : selectableSheets.filter((item) => item.positionId === effectivePositionId),
    [selectableSheets, effectivePositionId],
  );

  const updateFilter = (nextFloorId: number | 'all', nextSource: FulfillmentFilter) => {
    setFloorId(nextFloorId);
    setFulfillmentFilter(nextSource);
    if (
      selectedPositionId !== 'all' &&
      !filterTechnicalSheets(sheets, nextFloorId, nextSource).some(
        (item) => item.positionId === selectedPositionId,
      )
    ) {
      setSelectedPositionId('all');
    }
  };

  const projectCode = project?.code || sheets[0]?.orderCode || String(projectId);

  const handlePrint = async () => {
    if (!printAreaRef.current || displayedSheets.length === 0) return;
    setIsPrinting(true);
    try {
      await printProductionSheets(printAreaRef.current, projectCode, 'Ho-so-ky-thuat');
    } finally {
      setIsPrinting(false);
    }
  };

  const handleShare = async () => {
    setIsSharing(true);
    try {
      const { url } = await getTechnicalSheetShareLink(projectId, designOptionId);
      const copied = await copyToClipboard(url);
      if (copied) {
        toast.success(`Đã sao chép link (hết hạn sau ${TECHNICAL_SHEET_SHARE_DAYS} ngày)`);
      } else {
        window.prompt('Sao chép link chia sẻ (Ctrl+C):', url);
      }
    } catch (error: unknown) {
      toast.error(getShareErrorMessage(error));
    } finally {
      setIsSharing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-block" />
        <Skeleton className="h-96 w-full rounded-block" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-block border border-red-200/80 bg-red-50/50 p-6 text-center text-xs text-red-600">
        Không thể tải hồ sơ kỹ thuật các bộ cửa. Vui lòng thử lại.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <QuotationTechnicalSheetsToolbar
        floors={floors}
        selectableSheets={selectableSheets}
        displayedCount={displayedSheets.length}
        floorId={floorId}
        fulfillmentFilter={fulfillmentFilter}
        selectedPositionId={effectivePositionId}
        isPrinting={isPrinting}
        isSharing={isSharing}
        isLoading={isLoading}
        onFloorChange={(nextFloor) => updateFilter(nextFloor, fulfillmentFilter)}
        onFulfillmentChange={(nextSource) => updateFilter(floorId, nextSource)}
        onSelectPosition={setSelectedPositionId}
        onPrint={handlePrint}
        onShare={handleShare}
      />

      {displayedSheets.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-block border border-slate-200/80 bg-white p-10 text-center text-xs text-slate-400">
          <ClipboardList size={28} className="text-slate-300" />
          <p>
            {sheets.length === 0
              ? 'Dự án chưa có bộ cửa nào để hiển thị hồ sơ kỹ thuật.'
              : 'Không có bộ cửa nào phù hợp bộ lọc tầng hoặc nguồn cửa.'}
          </p>
        </div>
      ) : (
        <div
          id="technical-sheets-print-container"
          ref={printAreaRef}
          className="sheets-print-container space-y-5"
        >
          {displayedSheets.map((sheet, idx) => (
            <div key={sheet.positionId} className="print-page-break">
              <ProductionSheetCard
                sheet={sheet}
                index={idx}
                compactHeader={true}
                customerName={project?.customer?.name}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
