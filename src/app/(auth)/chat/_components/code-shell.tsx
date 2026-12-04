import { Lock } from 'lucide-react';

interface Props {
  title: string;
  description: string;
  children: React.ReactNode;
}

// Khung giữa màn hình cho màn đặt mã chat và nhập mã chat
export function CodeShell({ title, description, children }: Props) {
  return (
    <div className="flex h-full items-center justify-center overflow-y-auto p-4">
      <div className="w-full max-w-sm rounded-block border border-slate-200/80 bg-white p-5 md:p-6">
        <div className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Lock size={20} aria-hidden />
        </div>
        <h1 className="mt-3 text-xl font-semibold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
        <div className="mt-4 flex flex-col gap-3">{children}</div>
      </div>
    </div>
  );
}

export const CODE_LENGTH = 6;
export const isValidCode = (value: string) => /^\d{6}$/.test(value);
export const onlyDigits = (value: string) => value.replace(/\D/g, '').slice(0, CODE_LENGTH);
