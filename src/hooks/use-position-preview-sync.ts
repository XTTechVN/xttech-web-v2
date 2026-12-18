'use client';

import { useCallback } from 'react';
import { getPendingPositionPreviews, uploadPositionPreviewImage } from '@/actions';
import { renderDoorCadPng } from '@/components/door-studio/utils/door-cad-png';
import type { PositionPreviewTask } from '@/types';
import { useCan } from './use-can';

export const PREVIEW_SYNC_PERMISSION = 'project_door_position:update';

const BATCH_LIMIT = 20;
const UPLOAD_CONCURRENCY = 2;
const PREVIEW_MAX_SIDE_PX = 320;

export interface PositionPreviewSyncResult {
  uploaded: number;
  failed: number;
}

// Mỗi dự án chỉ chạy một phiên tạo ảnh tại một thời điểm (chịu StrictMode chạy đôi, nhiều chỗ kích hoạt)
const inflightByProject = new Map<number, Promise<PositionPreviewSyncResult>>();
// Cặp positionId:expectedHash đã lỗi trong phiên trình duyệt: không thử lại
const failedPairs = new Set<string>();

const pairKey = (task: PositionPreviewTask) => `${task.positionId}:${task.expectedHash}`;

function httpStatusOf(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const response = (error as { response?: { status?: number } }).response;
  return response?.status;
}

// Nhường luồng chính giữa từng cửa để UI không đứng
function yieldToMain(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => resolve(), { timeout: 200 });
    } else {
      setTimeout(resolve, 0);
    }
  });
}

async function uploadTask(
  projectId: number,
  task: PositionPreviewTask,
  bytes: Uint8Array,
  result: PositionPreviewSyncResult,
): Promise<void> {
  const key = pairKey(task);
  try {
    const blob = new Blob([new Uint8Array(bytes)], { type: 'image/png' });
    await uploadPositionPreviewImage(projectId, task.positionId, blob, task.expectedHash);
    result.uploaded += 1;
  } catch (error: unknown) {
    const status = httpStatusOf(error);
    // 409: cấu hình cửa đã đổi, lần sau tự vào danh sách. 403/404: không có quyền / cửa đã xóa.
    if (status === 409 || status === 403 || status === 404) return;
    failedPairs.add(key);
    result.failed += 1;
  }
}

async function runPreviewSync(projectId: number, positionIds?: number[]): Promise<PositionPreviewSyncResult> {
  const result: PositionPreviewSyncResult = { uploaded: 0, failed: 0 };
  const active = new Set<Promise<void>>();
  let cursor = 0;
  let maxRounds = Number.POSITIVE_INFINITY;

  for (let round = 0; round < maxRounds; round += 1) {
    let batch: PositionPreviewTask[];
    try {
      const response = await getPendingPositionPreviews(projectId, {
        limit: BATCH_LIMIT,
        afterPositionId: cursor || undefined,
        positionIds,
      });
      batch = response.items;
      if (round === 0) maxRounds = Math.ceil(response.meta.total / BATCH_LIMIT) + 1;
    } catch {
      // Chưa có quyền / BE chưa sẵn sàng: bỏ qua êm
      break;
    }
    if (batch.length === 0) break;

    for (const task of batch) {
      cursor = Math.max(cursor, task.positionId);
      if (!task.renderConfig || failedPairs.has(pairKey(task))) continue;
      await yieldToMain();
      // Vẽ tuần tự (chiếm luồng chính), upload song song tối đa UPLOAD_CONCURRENCY
      let bytes: Uint8Array;
      try {
        const png = await renderDoorCadPng(task.renderConfig, {
          hideDimensions: true,
          maxSidePx: PREVIEW_MAX_SIDE_PX,
          idKey: String(task.positionId),
        });
        bytes = png.bytes;
      } catch {
        failedPairs.add(pairKey(task));
        result.failed += 1;
        continue;
      }
      if (active.size >= UPLOAD_CONCURRENCY) await Promise.race(active);
      const job: Promise<void> = uploadTask(projectId, task, bytes, result).finally(() => {
        active.delete(job);
      });
      active.add(job);
    }
  }
  await Promise.all(active);
  return result;
}

/** Chạy (hoặc nhập vào phiên đang chạy) việc tạo bù ảnh của dự án. Nơi gọi tự kiểm quyền `PREVIEW_SYNC_PERMISSION` */
export function startPositionPreviewSync(projectId: number, positionIds?: number[]): Promise<PositionPreviewSyncResult> {
  const existing = inflightByProject.get(projectId);
  if (existing) return existing;
  const promise = runPreviewSync(projectId, positionIds)
    .catch((): PositionPreviewSyncResult => ({ uploaded: 0, failed: 0 }))
    .finally(() => {
      inflightByProject.delete(projectId);
    });
  inflightByProject.set(projectId, promise);
  return promise;
}

/**
 * Tạo bù ảnh PNG xem trước cho cửa CAD (nền, không chặn UI, không toast).
 * Chỉ chạy khi có quyền cập nhật vị trí cửa. Mỗi dự án một phiên tại một thời điểm.
 */
export function usePositionPreviewSync(projectId: number) {
  const { can } = useCan();
  const canSync = can(PREVIEW_SYNC_PERMISSION);

  const sync = useCallback(
    (positionIds?: number[]): Promise<PositionPreviewSyncResult> => {
      if (!canSync || !projectId) return Promise.resolve({ uploaded: 0, failed: 0 });
      return startPositionPreviewSync(projectId, positionIds);
    },
    [canSync, projectId],
  );

  return { sync, canSync };
}
