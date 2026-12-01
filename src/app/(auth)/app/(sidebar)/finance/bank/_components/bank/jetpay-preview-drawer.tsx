'use client';

import React from 'react';
import { Clock, Sparkles } from 'lucide-react';
import { Alert } from '@/components';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, Tag } from '@/components-remake';
import { VIETNAM_BANKS } from '@/config/finance';
import { showSuccessToast } from '@/utils/error';
import type { BankAccount } from '@/types';
import { JETPAY_FEATURE_CARDS, JETPAY_SECURITY_ITEMS } from './jetpay.constants';

export interface JetpayPreviewDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  actionTitle?: string;
  bankAccount?: BankAccount | null;
}

export function JetpayPreviewDrawer({
  isOpen,
  onClose,
  actionTitle = 'JetPay Open Banking',
  bankAccount,
}: JetpayPreviewDrawerProps) {
  const handleNotifyInterest = () => {
    showSuccessToast(
      `Đã ghi nhận yêu cầu kích hoạt sớm tính năng "${actionTitle}" cho doanh nghiệp của bạn!`,
    );
    onClose();
  };

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label={actionTitle} width={720}>
      <DrawerHeader compact title={actionTitle} onClose={onClose} />
      <DrawerBody>
        <div className="space-y-4 pt-4">
          <Tag tone="amber">Sắp ra mắt</Tag>

          <Alert variant="info" title="Tính năng đang trong lộ trình phát triển (Open Banking)">
            Cổng kết nối ngân hàng trực tuyến <strong>XTTech JetPay</strong> đang được hoàn thiện tích hợp bảo mật với các ngân hàng đối tác. Hiện tại bạn có thể quản lý số dư, Báo Có và Ủy nhiệm chi thủ công hoàn chỉnh tại trang Ngân hàng.
          </Alert>

          {bankAccount && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-block border border-primary/20 bg-primary/5 p-3 text-sm">
              <div>
                <span className="text-slate-500">Tài khoản đang chọn: </span>
                <strong className="text-slate-900">
                  {bankAccount.bankName} — {bankAccount.accountNumber}
                </strong>
              </div>
              <Tag tone="teal">{`${bankAccount.code} • TK ${bankAccount.glAccountCode || '1121'}`}</Tag>
            </div>
          )}

          <ul className="divide-y divide-slate-100 border-y border-slate-100">
            {JETPAY_FEATURE_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <li key={card.id} className="flex items-start gap-3 py-3">
                  <Icon size={18} className="mt-0.5 flex-none text-primary" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-slate-900">{card.title}</h3>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock size={12} />
                        {card.etaBadge}
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{card.description}</p>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700">
              Ngân hàng dự kiến hỗ trợ đồng bộ sao kê &amp; chi hộ:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {VIETNAM_BANKS.map((bank) => (
                <span
                  key={bank.code}
                  className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700"
                >
                  <span className="font-mono font-bold text-primary">{bank.code}</span>
                  <span>{bank.shortName}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 md:grid-cols-3">
            {JETPAY_SECURITY_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-2 rounded-control bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600"
                >
                  <Icon size={14} className="flex-none text-primary" />
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          <Button icon={<Sparkles size={16} />} onClick={handleNotifyInterest} className="flex-1 md:flex-none">
            Đăng ký trải nghiệm sớm
          </Button>
        </div>
      </DrawerFooter>
    </Drawer>
  );
}
