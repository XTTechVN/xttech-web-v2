import axios from 'axios';
import { ShieldAlert } from 'lucide-react';
import {
  TECHNICAL_SHEET_SHARE_ERROR_FALLBACK,
  TECHNICAL_SHEET_SHARE_ERROR_MAP,
} from '@/config';

export const getShareViewErrorMessage = (error: unknown): string => {
  if (!axios.isAxiosError(error)) return TECHNICAL_SHEET_SHARE_ERROR_FALLBACK;
  const code: unknown = error.response?.data?.details?.code;
  if (typeof code === 'string' && TECHNICAL_SHEET_SHARE_ERROR_MAP[code]) {
    return TECHNICAL_SHEET_SHARE_ERROR_MAP[code];
  }
  return TECHNICAL_SHEET_SHARE_ERROR_FALLBACK;
};

export function ShareError({ message }: { message: string }) {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
      <ShieldAlert className="text-amber-500" size={40} />
      <p className="text-sm text-stone-700">{message}</p>
    </main>
  );
}
