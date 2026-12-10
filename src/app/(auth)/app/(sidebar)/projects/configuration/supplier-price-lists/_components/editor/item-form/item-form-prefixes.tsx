'use client';

import { useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import { Input } from '@/components';
import { Button } from '@/components-remake';

const parsePrefixes = (raw: string): string[] =>
  raw
    .split(/[,\s;]+/)
    .map((p) => p.trim())
    .filter(Boolean);

interface ChipProps {
  label: string;
  removeLabel: string;
  onRemove: () => void;
}

/** Thẻ đang chọn kèm nút bỏ (tiền tố mã, mẫu cửa không còn thấy trong danh sách) */
export function RemovableChip({ label, removeLabel, onRemove }: ChipProps) {
  return (
    <span className="inline-flex min-h-10 max-w-full items-center gap-1 rounded-control border border-primary bg-primary/10 pl-3 pr-1 text-sm font-medium text-primary">
      <span className="truncate">{label}</span>
      <button
        type="button"
        aria-label={removeLabel}
        className="flex size-8 flex-none cursor-pointer items-center justify-center rounded-control md:hover:bg-primary/10"
        onClick={onRemove}
      >
        <X size={14} />
      </button>
    </span>
  );
}

interface Props {
  prefixes: string[];
  onChange: (prefixes: string[]) => void;
}

// Phần nâng cao của phạm vi áp dụng: tiền tố mã mẫu cửa (cách cũ, khớp theo đầu mã ở BE). Tiền tố đã có giữ nguyên, bỏ được
export function ItemFormPrefixes({ prefixes, onChange }: Props) {
  const [open, setOpen] = useState<boolean | null>(null);
  const [raw, setRaw] = useState('');
  const shown = open ?? prefixes.length > 0;

  const addTyped = () => {
    const taken = new Set(prefixes.map((p) => p.toLowerCase()));
    const typed = [...new Set(parsePrefixes(raw))].filter((p) => !taken.has(p.toLowerCase()));
    if (typed.length > 0) onChange([...prefixes, ...typed]);
    setRaw('');
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={shown}
        className="inline-flex w-fit cursor-pointer items-center gap-1 text-sm font-medium text-slate-600 md:hover:text-primary"
        onClick={() => setOpen(!shown)}
      >
        <ChevronDown size={14} className={shown ? 'rotate-180' : ''} aria-hidden />
        Nâng cao: tiền tố mã mẫu cửa{prefixes.length > 0 ? ` (${prefixes.length})` : ''}
      </button>
      {shown && (
        <>
          <p className="text-xs text-slate-500">Mục áp cho mọi mẫu cửa có mã bắt đầu bằng tiền tố (vd BR1 khớp cả BR10). Nên chọn mẫu cửa đích danh ở trên.</p>
          {prefixes.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {prefixes.map((p) => (
                <RemovableChip key={p} label={p} removeLabel={`Bỏ tiền tố ${p}`} onRemove={() => onChange(prefixes.filter((x) => x !== p))} />
              ))}
            </div>
          )}
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <Input
                aria-label="Thêm tiền tố mã mẫu cửa"
                value={raw}
                placeholder="VD: BR1, BR3 (không phân biệt hoa/thường)"
                onChange={(e) => setRaw(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter') return;
                  e.preventDefault();
                  addTyped();
                }}
              />
            </div>
            <Button variant="outline" disabled={parsePrefixes(raw).length === 0} onClick={addTyped}>
              Thêm
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
