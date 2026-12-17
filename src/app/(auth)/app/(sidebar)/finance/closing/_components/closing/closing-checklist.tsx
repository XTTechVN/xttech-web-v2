'use client';

import React from 'react';
import { AlertTriangle, ArrowRight, Ban, Info } from 'lucide-react';
import { Button, Tag } from '@/components-remake';
import { CLOSING_CHECK_LEVEL_MAP, CLOSING_CHECK_MAP, FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import type { ClosingCheck, ClosingCheckLevel, ClosingCheckTarget } from '@/types';
import { cn } from '@/utils';
import { CLOSING_CHECK_LEVEL_ORDER, CLOSING_CHECK_TARGET_LABEL } from './closing.constants';

interface ClosingChecklistProps {
  checks: ClosingCheck[];
  onNavigateTab?: (tab: ClosingCheckTarget) => void;
}

const LEVEL_BOX: Record<ClosingCheckLevel, string> = {
  blocker: 'border-rose-200 bg-rose-50 text-rose-900',
  warning: 'border-amber-200 bg-amber-50 text-amber-900',
  info: 'border-sky-200 bg-sky-50 text-sky-900',
};

const LEVEL_ICON: Record<ClosingCheckLevel, React.ReactNode> = {
  blocker: <Ban size={16} className="shrink-0 text-rose-600" />,
  warning: <AlertTriangle size={16} className="shrink-0 text-amber-600" />,
  info: <Info size={16} className="shrink-0 text-sky-600" />,
};

/** Danh sách kiểm tra trước khi kết chuyển: chặn (đỏ), cảnh báo (vàng), lưu ý (xanh) */
export function ClosingChecklist({ checks, onNavigateTab }: ClosingChecklistProps) {
  if (checks.length === 0) return null;
  const ordered = [...checks].sort(
    (a, b) => CLOSING_CHECK_LEVEL_ORDER[a.level] - CLOSING_CHECK_LEVEL_ORDER[b.level],
  );

  return (
    <section className="space-y-2" aria-label="Kiểm tra trước khi kết chuyển">
      <h3 className="font-heading text-sm font-semibold text-slate-800">Kiểm tra trước khi kết chuyển</h3>
      <ul className="space-y-2">
        {ordered.map((check, idx) => {
          const levelMeta = CLOSING_CHECK_LEVEL_MAP[check.level];
          const target = check.targetTab;
          return (
            <li
              key={`${check.code}-${idx}`}
              className={cn(
                'flex flex-col gap-2 rounded-control border px-3 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between',
                LEVEL_BOX[check.level],
              )}
            >
              <div className="flex min-w-0 items-start gap-2">
                {LEVEL_ICON[check.level]}
                <div className="min-w-0 space-y-0.5">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {CLOSING_CHECK_MAP[check.code]?.label || check.code}
                    <Tag tone={FINANCE_BADGE_TONE_MAP[levelMeta.variant]}>
                      {levelMeta.shortLabel || levelMeta.label}
                    </Tag>
                    {check.count !== null && check.count > 0 && (
                      <span className="font-mono text-xs tabular-nums">({check.count})</span>
                    )}
                  </p>
                  <p className="text-xs leading-relaxed opacity-90">{check.message}</p>
                </div>
              </div>
              {target && onNavigateTab && (
                <Button
                  variant="outline"
                  className="shrink-0 self-start sm:self-auto"
                  icon={<ArrowRight size={16} />}
                  onClick={() => onNavigateTab(target)}
                >
                  {`Đi tới ${CLOSING_CHECK_TARGET_LABEL[target]}`}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
