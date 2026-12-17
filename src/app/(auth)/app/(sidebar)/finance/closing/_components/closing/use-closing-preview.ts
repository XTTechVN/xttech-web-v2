'use client';

import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getClosingPreview, previewClosing } from '@/actions';
import type { ClosingPreviewRequest, CogsCandidate, CogsSelection } from '@/types';
import { getErrorCode, getErrorMessage } from '@/utils';
import { CLOSING_COGS_ERROR_MESSAGES, CLOSING_PREVIEW_DEBOUNCE_MS } from './closing.constants';

/** Số giá vốn kế toán đã sửa, theo khóa công trình; null = chưa sửa (dùng gợi ý) */
export type CogsOverrides = Record<string, number>;

const EMPTY_CANDIDATES: CogsCandidate[] = [];

export const cogsKey = (projectId: number | null): string => (projectId === null ? 'none' : String(projectId));

/** Giá vốn tối đa được chọn: số dư 154 (âm thì 0) */
export const cogsMax = (candidate: CogsCandidate): number => Math.max(0, candidate.wipBalance);

export const cogsAmountOf = (candidate: CogsCandidate, overrides: CogsOverrides | null): number =>
  overrides?.[cogsKey(candidate.projectId)] ?? candidate.selectedAmount;

/** Thông báo dễ hiểu cho lỗi giá vốn; mã khác dùng thông báo của máy chủ */
export function getClosingErrorMessage(err: unknown, fallback: string): string {
  const code = getErrorCode(err);
  return (code && CLOSING_COGS_ERROR_MESSAGES[code]) || getErrorMessage(err, fallback);
}

interface UseClosingPreviewArgs {
  year: number;
  month: number;
  postingDate: string;
  overrides: CogsOverrides | null;
  enabled: boolean;
}

/**
 * Xem trước kết chuyển: GET khi chưa sửa gì; POST (trễ 400ms) khi đã sửa giá vốn hoặc chọn ngày ghi sổ.
 * Danh sách công trình lấy từ GET (gợi ý gốc) để bảng giá vốn không nhảy theo từng lần POST.
 */
export function useClosingPreview({ year, month, postingDate, overrides, enabled }: UseClosingPreviewArgs) {
  const baseQuery = useQuery({
    queryKey: ['finance', 'closing', 'preview', year, month],
    queryFn: () => getClosingPreview({ year, month }),
    enabled,
    retry: false,
  });
  const candidates = baseQuery.data?.cogsCandidates ?? EMPTY_CANDIDATES;

  const invalidKeys = useMemo(() => {
    const keys = new Set<string>();
    if (!overrides) return keys;
    for (const c of candidates) {
      if (cogsAmountOf(c, overrides) > cogsMax(c)) keys.add(cogsKey(c.projectId));
    }
    return keys;
  }, [candidates, overrides]);

  const cogsSelections = useMemo<CogsSelection[] | null>(
    () =>
      overrides === null
        ? null
        : candidates
            .map((c) => ({ projectId: c.projectId, amount: cogsAmountOf(c, overrides) }))
            .filter((s) => s.amount > 0),
    [candidates, overrides],
  );

  const isDirty = overrides !== null || postingDate !== '';
  const payload = useMemo<ClosingPreviewRequest | null>(
    () =>
      isDirty && invalidKeys.size === 0
        ? { year, month, postingDate: postingDate || null, cogsSelections }
        : null,
    [isDirty, invalidKeys, year, month, postingDate, cogsSelections],
  );

  const [debounced, setDebounced] = useState<ClosingPreviewRequest | null>(payload);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(payload), CLOSING_PREVIEW_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [payload]);

  const postQuery = useQuery({
    queryKey: ['finance', 'closing', 'preview', 'post', debounced],
    queryFn: () => previewClosing(debounced as ClosingPreviewRequest),
    enabled: enabled && debounced !== null,
    retry: false,
    placeholderData: keepPreviousData,
  });

  const postData = postQuery.data;
  const postMatchesPeriod = Boolean(postData && postData.year === year && postData.month === month);
  const preview = isDirty && postMatchesPeriod ? postData : baseQuery.data;
  const isPending = isDirty && (payload !== debounced || postQuery.isFetching);

  const refetch = () => {
    void baseQuery.refetch();
    if (isDirty && debounced !== null) void postQuery.refetch();
  };

  return {
    preview,
    candidates,
    cogsSelections,
    invalidKeys,
    isLoading: baseQuery.isLoading,
    isError: baseQuery.isError,
    isFetching: baseQuery.isFetching || isPending,
    postError: isDirty && postQuery.isError ? postQuery.error : null,
    refetch,
  };
}
