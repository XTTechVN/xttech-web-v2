'use client';

import { AlertTriangle, XCircle } from 'lucide-react';
import type { ImportIssue } from '@/types';

interface Props {
  issues: ImportIssue[];
  /** Lý do thất bại ở lần duyệt trước (server trả trong `results`) */
  failedMessage?: string;
}

/** Danh sách lỗi và cảnh báo của một dòng; nội dung lấy từ `message` tiếng Việt của server */
export function ImportIssueList({ issues, failedMessage }: Props) {
  if (issues.length === 0 && !failedMessage) return null;
  return (
    <ul className="space-y-0.5 text-xs">
      {failedMessage && (
        <li className="flex items-start gap-1.5 font-medium text-red-700">
          <XCircle size={13} className="mt-0.5 flex-none" aria-hidden />
          <span>{`Lưu thất bại: ${failedMessage}`}</span>
        </li>
      )}
      {issues.map((issue, i) => {
        const isError = issue.severity === 'error';
        return (
          <li
            key={`${issue.code}-${issue.field ?? ''}-${i}`}
            className={isError ? 'flex items-start gap-1.5 text-red-700' : 'flex items-start gap-1.5 text-amber-700'}
          >
            {isError ? (
              <XCircle size={13} className="mt-0.5 flex-none" aria-hidden />
            ) : (
              <AlertTriangle size={13} className="mt-0.5 flex-none" aria-hidden />
            )}
            <span>{issue.message}</span>
          </li>
        );
      })}
    </ul>
  );
}
