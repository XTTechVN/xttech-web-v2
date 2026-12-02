'use client';

import React from 'react';
import { Select, Tabs, Tag } from '@/components-remake';
import { ACCOUNTING_REGIME_MAP, FINANCE_BADGE_TONE_MAP } from '@/config/finance';
import type { AccountingRegime, StatutoryPeriodType } from '@/types';
import {
  STATUTORY_MONTH_OPTIONS,
  STATUTORY_PERIOD_TYPE_OPTIONS,
  STATUTORY_QUARTER_OPTIONS,
  STATUTORY_SUBTABS,
  type StatutorySubTabKey,
} from './statutory-tax.constants';

export interface StatutoryTaxHeaderProps {
  activeRegime: AccountingRegime;
  taxYear: number;
  currentYear: number;
  periodType: StatutoryPeriodType;
  periodIndex: number;
  subTab: StatutorySubTabKey;
  onChangeYear: (year: number) => void;
  onChangePeriodType: (type: StatutoryPeriodType) => void;
  onChangePeriodIndex: (index: number) => void;
  onChangeSubTab: (tab: StatutorySubTabKey) => void;
}

export function StatutoryTaxHeader({
  activeRegime,
  taxYear,
  currentYear,
  periodType,
  periodIndex,
  subTab,
  onChangeYear,
  onChangePeriodType,
  onChangePeriodIndex,
  onChangeSubTab,
}: StatutoryTaxHeaderProps) {
  const regimeMeta = ACCOUNTING_REGIME_MAP[activeRegime] ?? ACCOUNTING_REGIME_MAP.tt99;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 rounded-block border border-slate-200/80 bg-white p-3 md:flex-row md:items-end">
        <div className="grid grid-cols-2 gap-3 md:flex md:flex-wrap md:items-end">
          <div className="md:w-32">
            <Select
              label="Năm"
              value={String(taxYear)}
              options={[currentYear - 1, currentYear, currentYear + 1].map((y) => ({
                value: String(y),
                label: `Năm ${y}`,
              }))}
              onChange={(v) => onChangeYear(Number(v))}
            />
          </div>
          <div className="md:w-48">
            <Select
              label="Loại kỳ"
              value={periodType}
              options={STATUTORY_PERIOD_TYPE_OPTIONS}
              onChange={(v) => {
                onChangePeriodType(v as StatutoryPeriodType);
                onChangePeriodIndex(1);
              }}
            />
          </div>
          {periodType !== 'annual' && (
            <div className="col-span-2 md:w-48">
              <Select
                label={periodType === 'month' ? 'Tháng' : 'Quý'}
                value={String(periodIndex)}
                options={periodType === 'month' ? STATUTORY_MONTH_OPTIONS : STATUTORY_QUARTER_OPTIONS}
                onChange={(v) => onChangePeriodIndex(Number(v))}
              />
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 md:ml-auto md:pb-2">
          <Tag tone={FINANCE_BADGE_TONE_MAP[regimeMeta.variant]}>{regimeMeta.shortLabel || regimeMeta.label}</Tag>
          <Tag>HTKK 5.8.4</Tag>
        </div>
      </div>

      <Tabs
        label="Báo cáo tài chính và kê khai thuế"
        tabs={STATUTORY_SUBTABS}
        value={subTab}
        onChange={onChangeSubTab}
        className="px-0"
      />
    </div>
  );
}
