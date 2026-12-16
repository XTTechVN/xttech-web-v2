'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ClipboardList } from 'lucide-react';
import { getPublicTechnicalSheets } from '@/actions';
import { Select, Skeleton } from '@/components';
import { ProductionSheetCard, filterTechnicalSheets } from '@/components/technical-sheets';
import { ShareError, getShareViewErrorMessage } from './share-error';

const chipClass = (active: boolean) =>
  `cursor-pointer rounded-control px-2.5 py-1 tabular-nums text-xs font-medium transition-colors ${
    active
      ? 'bg-primary font-semibold text-white'
      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
  }`;

export function ShareView({ token }: { token: string }) {
  const [floorId, setFloorId] = useState<number | 'all'>('all');
  const [selectedPositionId, setSelectedPositionId] = useState<number | 'all'>('all');

  const { data, isLoading, error } = useQuery({
    queryKey: ['public-technical-sheets', token],
    queryFn: () => getPublicTechnicalSheets(token),
    retry: false,
    refetchOnWindowFocus: false,
  });

  const sheets = useMemo(() => data?.sheets ?? [], [data]);
  const selectableSheets = useMemo(
    () => filterTechnicalSheets(sheets, floorId, 'all'),
    [sheets, floorId],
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

  if (error) return <ShareError message={getShareViewErrorMessage(error)} />;

  if (isLoading || !data) {
    return (
      <main className="mx-auto max-w-[1000px] space-y-4 p-4 sm:p-6">
        <Skeleton className="h-20 w-full rounded-block" />
        <Skeleton className="h-10 w-full rounded-block" />
        <Skeleton className="h-96 w-full rounded-block" />
      </main>
    );
  }

  const floorOptions = [
    { value: 'all', label: 'Tất cả tầng' },
    ...data.floors.map((floor) => ({ value: String(floor.id), label: floor.name })),
  ];

  return (
    <div className="min-h-screen bg-primary/5">
      <main className="mx-auto max-w-[1000px] space-y-4 p-4 sm:p-6">
        <header className="rounded-block border border-primary/20 bg-white p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Hồ sơ kỹ thuật bộ cửa
          </p>
          <h1 className="mt-1 text-lg font-bold leading-tight text-slate-900">
            {data.projectName || 'Dự án'}
            {data.projectCode && (
              <span className="ml-2 tabular-nums text-sm font-semibold text-primary">
                {data.projectCode}
              </span>
            )}
          </h1>
          {data.customerName && (
            <p className="mt-1 text-xs text-slate-600">Khách hàng: {data.customerName}</p>
          )}
        </header>

        <div className="space-y-2.5 rounded-block border border-slate-200/80 bg-white p-3">
          <div className="min-w-[165px] max-w-xs">
            <Select
              value={floorId === 'all' ? 'all' : String(floorId)}
              onChange={(e) => setFloorId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
              options={floorOptions}
              className="h-8 text-xs"
              fullWidth
            />
          </div>
          {selectableSheets.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedPositionId('all')}
                className={chipClass(effectivePositionId === 'all')}
              >
                Tất cả ({selectableSheets.length})
              </button>
              {selectableSheets.map((sheet, idx) => (
                <button
                  key={sheet.positionId}
                  type="button"
                  onClick={() => setSelectedPositionId(sheet.positionId)}
                  className={chipClass(effectivePositionId === sheet.positionId)}
                >
                  {String(idx + 1).padStart(2, '0')}. {sheet.positionCode}
                </button>
              ))}
            </div>
          )}
        </div>

        {displayedSheets.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-block border border-slate-200/80 bg-white p-10 text-center text-xs text-slate-400">
            <ClipboardList size={28} className="text-slate-300" />
            <p>Không có bộ cửa nào để hiển thị.</p>
          </div>
        ) : (
          <div className="space-y-5">
            {displayedSheets.map((sheet, idx) => (
              <ProductionSheetCard
                key={sheet.positionId}
                sheet={sheet}
                index={idx}
                compactHeader
                publicMode
                customerName={data.customerName}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
