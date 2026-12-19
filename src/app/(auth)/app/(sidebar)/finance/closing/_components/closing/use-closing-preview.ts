'use client';

import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getClosingPreview, previewClosing } from '@/actions';
import type { ClosingPreviewRequest, CogsCandidate, CogsSelection } from '@/types';
import { getErrorCode, getErrorMessage } from '@/utils';
import {
  CIT_AMOUNT_MAX_DIGITS,
  CLOSING_INPUT_ERROR_MESSAGES,
  CLOSING_PREVIEW_DEBOUNCE_MS,
} from './closing.constants';

/** Số giá vốn kế toán đã sửa, theo khóa công trình; null = chưa sửa (dùng gợi ý) */
export type CogsOverrides = Record<string, number>;

const EMPTY_CANDIDATES: CogsCandidate[] = [];

export const cogsKey = (projectId: number | null): string => (projectId === null ? 'none' : String(projectId));

/** Giá vốn tối đa được chọn: số dư 154 (âm thì 0) */
export const cogsMax = (candidate: CogsCandidate): number => Math.max(0, candidate.wipBalance);

export const cogsAmountOf = (candidate: CogsCandidate, overrides: CogsOverrides | null): number =>
  overrides?.[cogsKey(candidate.projectId)] ?? candidate.selectedAmount;

/** Thông báo dễ hiểu cho lỗi giá vốn / thuế; mã khác dùng thông báo của máy chủ */
export function getClosingErrorMessage(err: unknown, fallback: string): string {
  const code = getErrorCode(err);
  return (code && CLOSING_INPUT_ERROR_MESSAGES[code]) || getErrorMessage(err, fallback);
}

/** Lỗi của ô số thuế trích (chuỗi chữ số đã lọc); null = hợp lệ hoặc chưa sửa */
export function getCitInputError(citText: string | null): string | null {
  if (citText === null) return null;
  if (citText === '') return 'Nhập số tiền (nhập 0 nếu không trích kỳ này)';
  if (citText.length > CIT_AMOUNT_MAX_DIGITS) return 'Số tiền quá lớn';
  return null;
}

interface UseClosingPreviewArgs {
  year: number;
  month: number;
  postingDate: string;
  overrides: CogsOverrides | null;
  /** Chữ số ô "Số trích kỳ này"; null = chưa sửa (dùng gợi ý) */
  citText: string | null;
  enabled: boolean;
}

/**
 * Xem trước kết chuyển: GET khi chưa sửa gì; POST (trễ 400ms) khi đã sửa giá vốn, số thuế hoặc chọn ngày ghi sổ.
 * Danh sách công trình lấy từ GET (gợi ý gốc) để bảng giá vốn không nhảy theo từng lần POST.
 */
export function useClosingPreview({ year, month, postingDate, overrides, citText, enabled }: UseClosingPreviewArgs) {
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

  const citError = getCitInputError(citText);
  const citAmount = citText === null || citError !== null ? null : Number(citText);

  const isDirty = overrides !== null || postingDate !== '' || citText !== null;
  const hasInvalidInput = invalidKeys.size > 0 || citError !== null;
  const payload = useMemo<ClosingPreviewRequest | null>(
    () =>
      isDirty && !hasInvalidInput
        ? { year, month, postingDate: postingDate || null, cogsSelections, citAmount }
        : null,
    [isDirty, hasInvalidInput, year, month, postingDate, cogsSelections, citAmount],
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
    citAmount,
    citError,
    hasInvalidInput,
    isLoading: baseQuery.isLoading,
    isError: baseQuery.isError,
    isFetching: baseQuery.isFetching || isPending,
    postError: isDirty && postQuery.isError ? postQuery.error : null,
    refetch,
  };
}
