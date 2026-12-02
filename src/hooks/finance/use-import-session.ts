'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FINANCE_IMPORT_LIMITS, type ImportRowState } from '@/config/finance-excel-io';
import { showErrorToast } from '@/utils/error';
import type { FinanceImportCommitResponse, ImportResolution, ImportRowBase } from '@/types';
import { groupRows, isCanceled, type ImportGroup } from './import-session-utils';

export type { ImportGroup };

export type ImportFilter = 'all' | ImportRowState;

interface Options<Row extends ImportRowBase> {
  groupKeyOf: (row: Row) => string;
  /** Server validate lại toàn bộ; trả các dòng đã gắn issues / duplicate */
  validate: (rows: Row[], signal: AbortSignal) => Promise<Row[]>;
  commit: (rows: Row[]) => Promise<FinanceImportCommitResponse>;
}

/**
 * Trạng thái bảng nhập Excel dùng chung cho hóa đơn và phiếu: giữ dòng, gom nhóm, lọc, phân trang,
 * validate lại sau mỗi lần sửa (hẹn giờ 600 ms, hủy request cũ) và commit các nhóm hợp lệ.
 */
export function useImportSession<Row extends ImportRowBase>({ groupKeyOf, validate, commit }: Options<Row>) {
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilterState] = useState<ImportFilter>('all');
  const [page, setPage] = useState(0);
  const [validating, setValidating] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [failedByKey, setFailedByKey] = useState<Record<string, string>>({});
  /** rowKey các dòng thêm tay chưa bị chạm: chưa hiện lỗi (chỉ cục bộ, không vào payload) */
  const [pristine, setPristine] = useState<ReadonlySet<string>>(new Set());

  const rowsRef = useRef<Row[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const optionsRef = useRef({ groupKeyOf, validate, commit });
  useEffect(() => {
    optionsRef.current = { groupKeyOf, validate, commit };
  });

  const cancelPending = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    controllerRef.current?.abort();
    controllerRef.current = null;
  }, []);

  useEffect(() => cancelPending, [cancelPending]);

  const runValidate = useCallback(async () => {
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const validated = await optionsRef.current.validate(rowsRef.current, controller.signal);
      if (controller.signal.aborted) return;
      const byKey = new Map(validated.map((r) => [r.rowKey, r]));
      // Giữ nội dung người dùng vừa sửa; chỉ thay phần server quyết (issues, duplicate, gợi ý resolution)
      const merged = rowsRef.current.map((cur) => {
        const server = byKey.get(cur.rowKey);
        if (!server) return cur;
        const resolution: ImportResolution = server.duplicate
          ? cur.resolution && cur.resolution !== 'create'
            ? cur.resolution
            : null
          : (server.resolution ?? 'create');
        return { ...cur, issues: server.issues, duplicate: server.duplicate, resolution };
      });
      rowsRef.current = merged;
      setRows(merged);
    } catch (err) {
      if (!isCanceled(err, controller.signal)) {
        // Lỗi mạng khi kiểm tra lại: giữ nguyên bảng, lần sửa sau sẽ kiểm lại
        showErrorToast(err, 'Không thể kiểm tra lại dữ liệu nhập');
      }
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        setValidating(false);
      }
    }
  }, []);

  const scheduleValidate = useCallback(() => {
    cancelPending();
    if (rowsRef.current.length === 0) {
      setValidating(false);
      return;
    }
    setValidating(true);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void runValidate();
    }, FINANCE_IMPORT_LIMITS.validateDelayMs);
  }, [cancelPending, runValidate]);

  const replaceRows = useCallback((next: Row[]) => {
    rowsRef.current = next;
    setRows(next);
  }, []);

  const load = useCallback(
    (next: Row[]) => {
      cancelPending();
      setValidating(false);
      setFailedByKey({});
      setPristine(new Set());
      setFilterState('all');
      setPage(0);
      replaceRows(next);
    },
    [cancelPending, replaceRows],
  );

  const clearFailed = useCallback((keys: string[]) => {
    setFailedByKey((prev) => {
      if (!keys.some((k) => k in prev)) return prev;
      const next = { ...prev };
      keys.forEach((k) => delete next[k]);
      return next;
    });
  }, []);

  /** Người dùng đã chạm vào phiếu: từ giờ hiện lỗi cho cả phiếu */
  const touch = useCallback((keys: string[]) => {
    setPristine((prev) => {
      if (!keys.some((k) => prev.has(k))) return prev;
      const next = new Set(prev);
      keys.forEach((k) => next.delete(k));
      return next;
    });
  }, []);

  const updateRow = useCallback(
    (rowKey: string, patch: Partial<Row>) => {
      const keyOf = optionsRef.current.groupKeyOf;
      const target = rowsRef.current.find((r) => r.rowKey === rowKey);
      if (target) {
        const gk = keyOf(target);
        touch(rowsRef.current.filter((r) => keyOf(r) === gk).map((r) => r.rowKey));
      }
      replaceRows(rowsRef.current.map((r) => (r.rowKey === rowKey ? { ...r, ...patch } : r)));
      clearFailed([rowKey]);
      scheduleValidate();
    },
    [replaceRows, clearFailed, scheduleValidate, touch],
  );

  /** Sửa phần đầu phiếu: áp cho mọi dòng của nhóm (các dòng cùng số phiếu) */
  const updateGroup = useCallback(
    (groupKey: string, patch: Partial<Row>) => {
      const keyOf = optionsRef.current.groupKeyOf;
      const keys: string[] = [];
      replaceRows(
        rowsRef.current.map((r) => {
          if (keyOf(r) !== groupKey) return r;
          keys.push(r.rowKey);
          return { ...r, ...patch };
        }),
      );
      touch(keys);
      clearFailed(keys);
      scheduleValidate();
    },
    [replaceRows, clearFailed, scheduleValidate, touch],
  );

  const setGroupResolution = useCallback(
    (groupKey: string, resolution: ImportResolution) => {
      const keyOf = optionsRef.current.groupKeyOf;
      replaceRows(rowsRef.current.map((r) => (keyOf(r) === groupKey ? { ...r, resolution } : r)));
      scheduleValidate();
    },
    [replaceRows, scheduleValidate],
  );

  const removeGroup = useCallback(
    (groupKey: string) => {
      const keyOf = optionsRef.current.groupKeyOf;
      replaceRows(rowsRef.current.filter((r) => keyOf(r) !== groupKey));
      scheduleValidate();
    },
    [replaceRows, scheduleValidate],
  );

  const removeRow = useCallback(
    (rowKey: string) => {
      replaceRows(rowsRef.current.filter((r) => r.rowKey !== rowKey));
      scheduleValidate();
    },
    [replaceRows, scheduleValidate],
  );

  const addRow = useCallback(
    (row: Row, options?: { pristine?: boolean }) => {
      // Dòng thêm vào phiếu đang "Mới" thì cũng "Mới"
      const keyOf = optionsRef.current.groupKeyOf;
      const gk = keyOf(row);
      const joinsPristine = rowsRef.current.some((r) => keyOf(r) === gk && pristine.has(r.rowKey));
      if (options?.pristine ?? joinsPristine) setPristine((prev) => new Set(prev).add(row.rowKey));
      replaceRows([...rowsRef.current, row]);
      scheduleValidate();
    },
    [replaceRows, scheduleValidate, pristine],
  );

  const clearAll = useCallback(() => load([]), [load]);

  const groups = useMemo(() => groupRows(rows, groupKeyOf, pristine), [rows, groupKeyOf, pristine]);

  const counts = useMemo(() => {
    const c: Record<ImportFilter, number> = { all: groups.length, new: 0, ok: 0, warning: 0, error: 0, duplicate: 0 };
    for (const g of groups) c[g.state] += 1;
    return c;
  }, [groups]);

  const filteredGroups = useMemo(
    () => (filter === 'all' ? groups : groups.filter((g) => g.state === filter)),
    [groups, filter],
  );
  const pageSize = FINANCE_IMPORT_LIMITS.pageSize;
  const pageCount = Math.max(1, Math.ceil(filteredGroups.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const pageGroups = useMemo(
    () => filteredGroups.slice(safePage * pageSize, safePage * pageSize + pageSize),
    [filteredGroups, safePage, pageSize],
  );

  // Hợp lệ để duyệt: ok + warning (dòng lỗi, dòng trùng chưa chọn tạm bỏ qua)
  const committableCount = counts.ok + counts.warning;
  const skippedCount = counts.error + counts.duplicate;

  const setFilter = useCallback((next: ImportFilter) => {
    setFilterState(next);
    setPage(0);
  }, []);

  const commitValid = useCallback(async (): Promise<FinanceImportCommitResponse> => {
    cancelPending();
    setValidating(false);
    setPristine(new Set()); // Duyệt: từ giờ hiện đủ lỗi của mọi phiếu
    const send = groups.filter((g) => g.state === 'ok' || g.state === 'warning').flatMap((g) => g.rows);
    setCommitting(true);
    try {
      const res = await optionsRef.current.commit(send);
      const done = new Set<string>();
      const failed: Record<string, string> = {};
      for (const r of res.results) {
        for (const k of r.rowKeys) {
          if (r.outcome === 'failed') failed[k] = r.message ?? r.code ?? 'Thất bại';
          else done.add(k);
        }
      }
      replaceRows(rowsRef.current.filter((r) => !done.has(r.rowKey)));
      setFailedByKey(failed);
      // Bản ghi vừa tạo sẽ làm các dòng còn lại trùng: kiểm tra lại
      scheduleValidate();
      return res;
    } finally {
      setCommitting(false);
    }
  }, [groups, cancelPending, replaceRows, scheduleValidate]);

  return {
    rows,
    groups,
    counts,
    filter,
    setFilter,
    pageGroups,
    page: safePage,
    pageCount,
    setPage,
    validating,
    committing,
    failedByKey,
    committableCount,
    skippedCount,
    load,
    clearAll,
    updateRow,
    updateGroup,
    setGroupResolution,
    removeGroup,
    removeRow,
    addRow,
    commitValid,
  };
}
