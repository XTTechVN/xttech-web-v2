'use client';

import React from 'react';
import { AlertTriangle, ArrowRight, Ban, CheckCircle2, Info } from 'lucide-react';
import { Button, Tag } from '@/components-remake';
import { CLOSING_CHECK_LEVEL_MAP, CLOSING_CHECK_MAP, FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import type { ClosingCheck, ClosingCheckLevel, ClosingCheckTarget } from '@/types';
import { cn } from '@/utils';
import { CLOSING_CHECK_LEVEL_ORDER, CLOSING_CHECK_TARGET_LABEL } from './closing.constants';

interface ClosingChecklistProps {
  checks: ClosingCheck[];
  onNavigateTab?: (tab: ClosingCheckTarget) => void;
}

const LEVELS: ClosingCheckLevel[] = ['blocker', 'warning', 'info'];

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
  const ordered = [...checks].sort(
    (a, b) => CLOSING_CHECK_LEVEL_ORDER[a.level] - CLOSING_CHECK_LEVEL_ORDER[b.level],
  );
  const counts: Record<ClosingCheckLevel, number> = { blocker: 0, warning: 0, info: 0 };
  for (const check of ordered) {
    counts[check.level] += 1;
  }

  return (
    <section className="space-y-2" aria-label="Kiểm tra trước khi kết chuyển">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-heading text-sm font-semibold text-slate-800">Kiểm tra trước khi kết chuyển</h3>
        {ordered.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {LEVELS.filter((level) => counts[level] > 0).map((level) => {
              const meta = CLOSING_CHECK_LEVEL_MAP[level];
              return (
                <Tag key={level} tone={FINANCE_BADGE_TONE_MAP[meta.variant]}>
                  {`${counts[level]} ${meta.shortLabel || meta.label}`}
                </Tag>
              );
            })}
          </div>
        )}
      </div>

      {ordered.length === 0 ? (
        <p className="flex items-center gap-2 rounded-control border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          <CheckCircle2 size={16} className="shrink-0" />
          Đã đạt tất cả kiểm tra trước khi kết chuyển
        </p>
      ) : (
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
      )}
    </section>
  );
}
