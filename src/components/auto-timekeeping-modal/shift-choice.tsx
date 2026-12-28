'use client';

import { ChevronRight, LogIn, LogOut } from 'lucide-react';
import { DrawerBody, DrawerFooter } from '@/components-remake';
import type { AttendanceGateState } from '@/types';

export type ShiftChoiceValue = 'next' | 'leave';

interface Props {
  gate: AttendanceGateState;
  onChoose: (value: ShiftChoiceValue) => void;
  extra?: React.ReactNode;
}

const hhmm = (v?: string) => v?.slice(0, 5) ?? '';

// Ca trước quên chấm ra mà đã tới ca sau: hỏi thay vì tự đoán
export function ShiftChoice({ gate, onChoose, extra }: Props) {
  const previous = gate.openSession?.shiftName ?? 'Ca trước';
  const next = gate.shift?.name ?? 'Ca sau';
  const options = [
    { value: 'next' as const, icon: LogIn, title: `Vào ${next}`, hint: `${previous} được tự chấm ra theo giờ hết ca, vẫn tính đủ công` },
    { value: 'leave' as const, icon: LogOut, title: `Chỉ chấm ra ${previous}`, hint: `Tôi nghỉ ${next}, cần gửi đơn nghỉ phép` },
  ];

  return (
    <>
      <DrawerBody>
        <div className="flex flex-col gap-4 pt-5">
          <p className="text-sm text-slate-700">
            Bạn vào {previous} lúc <strong className="font-semibold tabular-nums">{hhmm(gate.openSession?.checkIn)}</strong> và chưa chấm ra. {next} bắt đầu lúc{' '}
            <strong className="font-semibold tabular-nums">{hhmm(gate.shift?.startTime)}</strong>. Bạn muốn:
          </p>
          <div className="flex flex-col gap-2">
            {options.map(({ value, icon: Icon, title, hint }) => (
              <button
                key={value}
                type="button"
                onClick={() => onChoose(value)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-block border border-slate-200 px-3 py-3 text-left transition active:bg-slate-50 md:hover:border-primary/40 md:hover:bg-primary/5"
              >
                <Icon size={20} className="flex-none text-primary" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-slate-900">{title}</span>
                  <span className="mt-0.5 block text-xs text-slate-500">{hint}</span>
                </span>
                <ChevronRight size={16} className="flex-none text-slate-400" />
              </button>
            ))}
          </div>
        </div>
      </DrawerBody>
      {extra && <DrawerFooter>{extra}</DrawerFooter>}
    </>
  );
}
