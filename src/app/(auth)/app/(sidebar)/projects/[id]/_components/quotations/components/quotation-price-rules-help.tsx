'use client';

import React from 'react';
import { HelpCircle } from 'lucide-react';
import { Tooltip } from '@/components';
import { formatCurrency } from '@/utils';

interface PriceRulesHelpTooltipProps {
  threshold: number;
  below: number;
  above: number;
  supplier: number;
}

const formatMultiplier = (value: number): string =>
  value.toLocaleString('vi-VN', { maximumFractionDigits: 2 });

// Nút dấu ? giải thích cách tính giá gợi ý cho phụ kiện và cửa nhà cung cấp, dùng đúng số đang nhập
export function PriceRulesHelpTooltip({
  threshold,
  below,
  above,
  supplier,
}: PriceRulesHelpTooltipProps) {
  const thresholdText = formatCurrency(threshold);
  const exampleText = formatCurrency(1000000 * below);

  return (
    <Tooltip
      position="bottom"
      className="w-72 sm:w-96 max-w-[calc(100vw-2rem)] whitespace-normal text-left p-3.5 leading-relaxed left-0 right-auto translate-x-0 font-normal shadow-xl border border-slate-700"
      content={
        <div className="space-y-2.5 text-xs text-slate-100">
          <div className="font-semibold text-xs text-white border-b border-slate-700 pb-1.5">
            Cách hệ thống gợi ý giá bán
          </div>

          <p className="text-slate-300">
            <b className="text-emerald-300">Đang tắt:</b> lấy giá vốn cả bộ cửa (đã gồm phụ kiện) cộng
            một mức lãi chung.
          </p>

          <div className="space-y-1">
            <p className="text-slate-300">
              <b className="text-sky-300">Đang bật:</b> phụ kiện và cửa nhà cung cấp được báo riêng,
              bằng giá nhập nhân hệ số:
            </p>
            <ul className="list-disc pl-4 space-y-0.5 text-slate-200">
              <li>
                Phụ kiện của một bộ cửa dưới {thresholdText} → giá nhập × {formatMultiplier(below)}
              </li>
              <li>
                Phụ kiện từ {thresholdText} trở lên → giá nhập × {formatMultiplier(above)}
              </li>
              <li>Cửa nhà cung cấp → giá nhà cung cấp × {formatMultiplier(supplier)}</li>
            </ul>
          </div>

          <p className="text-slate-300">Phần cửa còn lại vẫn tính lãi như cũ.</p>

          <div className="bg-slate-800/90 rounded px-2 py-1 text-slate-200">
            <span className="font-semibold text-amber-300">Ví dụ:</span> phụ kiện nhập{' '}
            <b>{formatCurrency(1000000)}</b> → gợi ý bán <b>{exampleText}</b> (chưa tính VAT).
          </div>

          <p className="text-xs text-slate-300 bg-primary/30 border border-primary/40 rounded px-2 py-1">
            Giá sửa tay trên từng bộ cửa luôn được ưu tiên. Giá gợi ý cuối cùng đã cộng thêm VAT theo % đã nhập.
          </p>
        </div>
      }
    >
      <button
        type="button"
        aria-label="Giải thích giá phụ kiện và giá nhà cung cấp"
        className="inline-flex items-center justify-center w-4 h-4 rounded-full text-slate-400 hover:text-primary hover:bg-primary/10 transition-colors cursor-help"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>
    </Tooltip>
  );
}
