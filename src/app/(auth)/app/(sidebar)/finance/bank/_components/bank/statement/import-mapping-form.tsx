'use client';

import { useState } from 'react';
import { DrawerSection, Select, Tabs, type SelectOption } from '@/components-remake';
import { Checkbox } from '@/components';
import {
  BANK_COLUMN_LABELS,
  BANK_MAPPING_SOURCE_MAP,
  EMPTY_BANK_MAPPING,
  type BankColumnField,
} from '@/config/finance-bank-statement';
import type { BankStatementMapping, BankStatementPreview } from '@/types';

type AmountMode = 'single' | 'split';

const AMOUNT_MODES: Array<{ value: AmountMode; label: string }> = [
  { value: 'split', label: 'Hai cột Ghi nợ / Ghi có' },
  { value: 'single', label: 'Một cột Số tiền' },
];

const columnLetter = (index: number): string =>
  (index >= 26 ? columnLetter(Math.floor(index / 26) - 1) : '') + String.fromCharCode(65 + (index % 26));

interface ImportMappingFormProps {
  preview: BankStatementPreview;
  /** Cách chọn cột người dùng vừa chỉnh; chưa chỉnh thì theo server */
  requested?: BankStatementMapping;
  onSheet: (sheetName: string) => void;
  onMapping: (mapping: BankStatementMapping) => void;
}

export function ImportMappingForm({ preview, requested, onSheet, onMapping }: ImportMappingFormProps) {
  const mapping: BankStatementMapping = requested ??
    preview.mapping ?? { ...EMPTY_BANK_MAPPING, headerRow: preview.headerRow ?? 1 };
  const [chosenMode, setChosenMode] = useState<AmountMode | null>(null);
  const mode: AmountMode = chosenMode ?? (mapping.amount !== null ? 'single' : 'split');

  const columnOptions: SelectOption[] = preview.headers.map((header, index) => ({
    value: String(index),
    label: `${columnLetter(index)}: ${header || '(không tên)'}`,
  }));
  const rowOptions: SelectOption[] = preview.rawRows.map((row, index) => ({
    value: String(index + 1),
    label: `Dòng ${index + 1}: ${row.filter(Boolean).join(' | ')}`,
  }));

  const column = (field: BankColumnField) => (
    <Select
      key={field}
      label={BANK_COLUMN_LABELS[field]}
      value={mapping[field] === null ? '' : String(mapping[field])}
      options={columnOptions}
      clearLabel="Không chọn"
      menuMinWidth={240}
      onChange={(value) => onMapping({ ...mapping, [field]: value === '' ? null : Number(value) })}
    />
  );

  return (
    <DrawerSection title="2. Chọn cột">
      {preview.mappingSource && (
        <p className="text-xs text-slate-500">{BANK_MAPPING_SOURCE_MAP[preview.mappingSource]}</p>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {preview.sheets.length > 1 && (
          <Select
            label="Trang tính (sheet)"
            value={preview.sheetName}
            options={preview.sheets.map((s) => ({ value: s, label: s }))}
            onChange={onSheet}
          />
        )}
        <Select
          label="Dòng tiêu đề"
          value={String(mapping.headerRow)}
          options={rowOptions}
          menuMinWidth={360}
          onChange={(value) => onMapping({ ...mapping, headerRow: Number(value) })}
        />
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {column('date')}
        {column('description')}
      </div>
      <Tabs
        label="Cách ghi số tiền"
        tabs={AMOUNT_MODES}
        value={mode}
        autoScroll={false}
        className="px-0"
        onChange={(next) => {
          setChosenMode(next);
          onMapping(
            next === 'single'
              ? { ...mapping, debit: null, credit: null }
              : { ...mapping, amount: null, invertSign: false },
          );
        }}
      />
      <div className="grid gap-3 md:grid-cols-2">
        {mode === 'single' ? column('amount') : [column('debit'), column('credit')]}
      </div>
      {mode === 'single' && (
        <label className="flex min-h-11 items-center gap-2 text-sm text-slate-700 md:min-h-0">
          <Checkbox checked={mapping.invertSign} onChange={(e) => onMapping({ ...mapping, invertSign: e.target.checked })} />
          Đảo dấu (tệp ghi tiền ra là số dương)
        </label>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {column('balance')}
        {column('reference')}
      </div>
    </DrawerSection>
  );
}
