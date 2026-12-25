import dayjs from 'dayjs';
import { formatCurrency } from '@/utils/currency';
import type { BankStatementDirection } from '@/types';

export const STATEMENT_QUERY_KEY = ['finance', 'bank-statement'] as const;

export const formatDay = (value: string | null) => (value ? dayjs(value).format('DD/MM/YYYY') : '---');

export const formatSigned = (value: number) => `${value > 0 ? '+' : ''}${formatCurrency(value)}`;

export const signedAmount = (direction: BankStatementDirection, amount: number) =>
  direction === 'in' ? amount : -amount;
