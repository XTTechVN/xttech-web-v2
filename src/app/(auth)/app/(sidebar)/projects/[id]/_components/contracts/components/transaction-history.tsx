'use client';

import { useCan } from '@/hooks';

import React, { useState } from 'react';
import { DollarSign, Image as ImageIcon, Receipt, RotateCcw } from 'lucide-react';
import { Button, Modal } from '@/components';
import { PAYMENT_METHOD_MAP } from '@/config';
import type { PaymentTransactionItem, ProjectLedgerSummary } from '@/types';
import { formatCurrency, getFileUrl } from '@/utils';
import { highlightKey } from '@/utils/highlight-row';

interface TransactionHistoryProps {
  transactions: PaymentTransactionItem[];
  ledger?: ProjectLedgerSummary;
  isLoading: boolean;
  canCollect: boolean;
  onCollect: () => void;
  onReverse: (transaction: PaymentTransactionItem) => void;
}

const formatDateTime = (value: string): string =>
  new Date(value).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

function CollectionProgress({ ledger }: { ledger?: ProjectLedgerSummary }) {
  const total = ledger?.totalContractValue ?? 0;
  const collected = ledger?.totalCollected ?? 0;
  const percent = total > 0 ? Math.min(100, Math.round((collected / total) * 100)) : 0;

  return (
    <div className="bg-slate-50/80 rounded-control p-3 border border-slate-100 space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-600 font-medium">Tiến độ thanh toán</span>
        <span className="font-semibold text-emerald-600">{percent}%</span>
      </div>
      <div className="w-full bg-slate-200/70 rounded-full h-1.5 overflow-hidden">
        <div
          className="bg-emerald-500 h-full rounded-full transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-xs text-slate-400 pt-0.5">
        <span>Đã thu: {formatCurrency(collected)}</span>
        <span>Còn lại: {formatCurrency(ledger?.remainingDebt)}</span>
      </div>
    </div>
  );
}

function TransactionRow({
  transaction,
  onReverse,
  onPreviewImage,
}: {
  transaction: PaymentTransactionItem;
  onReverse: (transaction: PaymentTransactionItem) => void;
  onPreviewImage: (transaction: PaymentTransactionItem) => void;
}) {
  const { can } = useCan();
  const isNegative = transaction.amount < 0;
  const canReverse = transaction.amount > 0 && !transaction.reversalOfId;

  return (
    <div
      data-highlight-id={highlightKey('payment_transaction', transaction.id)}
      className={`p-3 text-xs flex items-start justify-between gap-3 ${
        isNegative ? 'bg-red-50/40 text-red-700' : 'hover:bg-slate-50/60'
      }`}
    >
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-slate-800">{transaction.transactionCode}</span>
          <span className="text-xs text-slate-400">
            {formatDateTime(transaction.transactionDate || transaction.createdAt)}
          </span>
          <span className="text-xs px-1 rounded bg-slate-100 text-slate-600">
            {PAYMENT_METHOD_MAP[transaction.paymentMethod] ?? transaction.paymentMethod}
          </span>
        </div>
        {transaction.note && <p className="text-slate-600 text-xs truncate">{transaction.note}</p>}
        {transaction.bankReference && (
          <span className="text-xs text-slate-400 block">
            Mã GD ngân hàng: {transaction.bankReference}
          </span>
        )}
        {transaction.receiptImage && (
          <button
            type="button"
            onClick={() => onPreviewImage(transaction)}
            className="mt-1 inline-flex cursor-pointer items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs font-medium text-primary hover:bg-primary/5"
            title="Nhấn để phóng to ảnh chứng từ"
          >
            <img
              src={getFileUrl(transaction.receiptImage)}
              alt="Chứng từ"
              className="h-5 w-5 rounded-xs object-cover"
            />
            <ImageIcon size={11} />
            <span>Xem ảnh chứng từ</span>
          </button>
        )}
      </div>
      <div className="text-right shrink-0 space-y-1">
        <div className={`font-semibold text-xs ${isNegative ? 'text-red-600' : 'text-emerald-600'}`}>
          {transaction.amount > 0 ? `+${formatCurrency(transaction.amount)}` : formatCurrency(transaction.amount)}
        </div>
        {canReverse && can('payment:reverse') && (
          <button
            type="button"
            title="Hoàn tiền cho khoản này"
            onClick={() => onReverse(transaction)}
            className="px-1.5 py-0.5 bg-red-50 hover:bg-red-100 text-red-600 rounded text-xs font-medium cursor-pointer transition-colors inline-flex items-center gap-1 border-0"
          >
            <RotateCcw size={10} /> Hoàn tiền
          </button>
        )}
      </div>
    </div>
  );
}

export function TransactionHistory({
  transactions,
  ledger,
  isLoading,
  canCollect,
  onCollect,
  onReverse,
}: TransactionHistoryProps) {
  const { can } = useCan();
  const [previewTx, setPreviewTx] = useState<PaymentTransactionItem | null>(null);

  return (
    <div className="bg-white rounded-control border border-slate-200/70 p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
            Lịch sử thanh toán
            <span className="px-1.5 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
              {transactions.length}
            </span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">Danh sách các lần thu tiền và hoàn tiền</p>
        </div>
        {can('payment:create') && (
          <Button
            variant="primary"
            size="sm"
            leftIcon={<DollarSign size={14} />}
            disabled={!canCollect}
            title={canCollect ? undefined : 'Cần có hợp đồng đã ký để thu tiền'}
            onClick={onCollect}
            className="h-7 text-xs font-semibold px-2.5"
          >
            Tạo phiếu thu
          </Button>
        )}
      </div>

      <CollectionProgress ledger={ledger} />

      {isLoading && (
        <p className="text-xs text-slate-400 text-center py-6">Đang tải lịch sử thanh toán...</p>
      )}
      {!isLoading && transactions.length === 0 && (
        <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-control">
          <Receipt size={22} className="mx-auto text-slate-300 mb-1.5" />
          Chưa có lượt thu tiền nào.
        </div>
      )}
      {!isLoading && transactions.length > 0 && (
        <div className="divide-y divide-slate-100 border border-slate-100 rounded-control overflow-hidden max-h-[460px] overflow-y-auto">
          {transactions.map((tx) => (
            <TransactionRow
              key={tx.id}
              transaction={tx}
              onReverse={onReverse}
              onPreviewImage={setPreviewTx}
            />
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(previewTx?.receiptImage)}
        onClose={() => setPreviewTx(null)}
        title={`Ảnh chứng từ — ${previewTx?.transactionCode ?? ''}`}
        className="max-w-lg w-full"
      >
        {previewTx?.receiptImage && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-control border border-slate-100">
              <span>
                Số tiền:{' '}
                <strong className="text-emerald-600">{formatCurrency(previewTx.amount)}</strong>
              </span>
              <span>
                Thời gian: <strong>{formatDateTime(previewTx.transactionDate || previewTx.createdAt)}</strong>
              </span>
            </div>
            <div className="flex justify-center rounded-control border border-slate-200 bg-slate-900/5 p-2">
              <img
                src={getFileUrl(previewTx.receiptImage)}
                alt={`Chứng từ ${previewTx.transactionCode}`}
                className="max-h-[65vh] w-auto max-w-full rounded object-contain"
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
