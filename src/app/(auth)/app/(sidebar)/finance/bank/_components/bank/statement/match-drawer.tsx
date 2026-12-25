'use client';

import { useState } from 'react';
import type { BankAccount, BankStatementLine } from '@/types';
import { MatchSession } from './match-session';

interface MatchDrawerProps {
  bank: BankAccount;
  line: BankStatementLine | null;
  onClose: () => void;
}

export function MatchDrawer({ bank, line, onClose }: MatchDrawerProps) {
  // Giữ dòng vừa mở để ngăn còn nội dung lúc đóng; mỗi lần mở là một phiên chọn mới
  const [shown, setShown] = useState({ line, open: line !== null, seq: 0 });
  if (line !== null && (!shown.open || line !== shown.line)) setShown({ line, open: true, seq: shown.seq + 1 });
  else if (line === null && shown.open) setShown({ ...shown, open: false });

  if (!shown.line) return null;
  return <MatchSession key={shown.seq} bank={bank} line={shown.line} isOpen={line !== null} onClose={onClose} />;
}
