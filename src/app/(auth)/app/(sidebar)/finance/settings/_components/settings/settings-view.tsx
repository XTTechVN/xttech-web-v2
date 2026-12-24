'use client';

import React from 'react';
import Link from 'next/link';
import { Settings } from 'lucide-react';
import { Tabs, TabState } from '@/components-remake';
import { useCan } from '@/hooks';
import { useFinanceSettingQuery, useFinanceSubTab } from '@/hooks/finance';
import type {
  Account,
  AutoPostingTemplate,
  BankAccount,
  CostItem,
  FinanceSetting,
} from '@/types';
import { FixedAssetsSection } from '../fixed-assets';
import { AuditLogsSection } from './audit-logs-section';
import { CoaTreeSection } from './coa-tree-section';
import { CostItemsSection } from './cost-items-section';
import { FiscalYearConfigSection } from './fiscal-year-config-section';
import { FundsBanksSection } from './funds-banks-section';
import { RegimeSettingsSection } from './regime-settings-section';
import { SETTINGS_ASSET_TAB, SETTINGS_SUBTABS } from './settings.constants';
import { TaxpayerProfileSection } from './taxpayer-profile-section';
import { TemplatesSection } from './templates-section';

export interface SettingsViewProps {
  setting: FinanceSetting | null;
  accounts: Account[];
  bankAccounts: BankAccount[];
  costItems: CostItem[];
  autoPostingTemplates: AutoPostingTemplate[];
  onRefreshMaster: () => Promise<void> | void;
  onOpenOpeningBalance: () => void;
  onCreateAccount: (parentAccount?: Account) => void;
  onEditAccount: (account: Account) => void;
  onCreateBankAccount: () => void;
  onEditBankAccount: (bank: BankAccount) => void;
  onCreateCostItem: () => void;
  onEditCostItem: (item: CostItem) => void;
  onCreateAutoPosting: () => void;
  onEditAutoPosting: (template: AutoPostingTemplate) => void;
}

export function SettingsView({
  setting,
  accounts,
  bankAccounts,
  costItems,
  autoPostingTemplates,
  onRefreshMaster,
  onOpenOpeningBalance,
  onCreateAccount,
  onEditAccount,
  onCreateBankAccount,
  onEditBankAccount,
  onCreateCostItem,
  onEditCostItem,
  onCreateAutoPosting,
  onEditAutoPosting,
}: SettingsViewProps) {
  const { can } = useCan();
  const settingQuery = useFinanceSettingQuery();
  // Tab TSCĐ cần `finance_asset:manage`; các tab còn lại cần `finance_setting:manage`
  const canSetting = can('finance_setting:manage');
  const canAsset = can('finance_asset:manage');
  const visibleTabs = SETTINGS_SUBTABS.filter((t) =>
    t.value === SETTINGS_ASSET_TAB ? canAsset : canSetting,
  );
  const [subTab, setSubTab] = useFinanceSubTab(
    visibleTabs.map((t) => t.value),
    canSetting ? 'regime' : SETTINGS_ASSET_TAB,
  );

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="flex-none rounded-control bg-primary/5 p-2 text-primary">
            <Settings size={18} />
          </div>
          <div className="min-w-0">
            <h3 className="font-heading text-base font-semibold text-slate-900">
              Thiết lập Chế độ Kế toán &amp; Danh mục Tài chính Chuẩn
            </h3>
            <p className="text-xs text-slate-500">
              Quản lý Thông tư 99/133, Hồ sơ Người nộp thuế, Hệ thống Tài khoản phân cấp, Quỹ tiền mặt TK 1111, Ngân hàng, Khoản mục &amp; Mẫu định khoản
              {can('role:read') && (
                <>
                  {' '}• Quyền tài chính được cấp ở{' '}
                  <Link href="/app/access/roles" className="font-semibold text-primary underline">
                    màn Vai trò
                  </Link>
                </>
              )}
            </p>
          </div>
        </div>

        <Tabs
          label="Mục thiết lập tài chính"
          tabs={visibleTabs}
          value={subTab}
          onChange={setSubTab}
          autoScroll={false}
          className="flex-wrap gap-x-5 gap-y-0 overflow-x-visible px-0"
        />
      </div>

      {/* Chưa có dữ liệu thì không dựng form, tránh lưu đè cài đặt bằng giá trị mặc định */}
      {(subTab === 'regime' || subTab === 'taxpayer_profile') && !setting && (
        <TabState
          loading={settingQuery.isPending}
          error={settingQuery.isError}
          onRetry={() => settingQuery.refetch()}
          empty
          emptyText="Chưa có thiết lập kế toán."
        >
          {null}
        </TabState>
      )}

      {subTab === 'regime' && setting && (
        <RegimeSettingsSection
          key={setting?.updatedAt || 'default-setting'}
          setting={setting}
          onRefreshMaster={onRefreshMaster}
          onOpenOpeningBalance={onOpenOpeningBalance}
        />
      )}

      {subTab === 'taxpayer_profile' && setting && (
        <TaxpayerProfileSection
          key={setting?.updatedAt || 'default-taxpayer'}
          setting={setting}
          onRefreshMaster={onRefreshMaster}
        />
      )}

      {subTab === 'fiscal_years' && <FiscalYearConfigSection />}

      {subTab === 'coa' && (
        <CoaTreeSection
          accounts={accounts}
          onRefreshMaster={onRefreshMaster}
          onCreateAccount={onCreateAccount}
          onEditAccount={onEditAccount}
        />
      )}

      {subTab === 'templates' && (
        <TemplatesSection
          templates={autoPostingTemplates}
          onRefreshMaster={onRefreshMaster}
          onCreateAutoPosting={onCreateAutoPosting}
          onEditAutoPosting={onEditAutoPosting}
        />
      )}

      {subTab === 'funds_banks' && (
        <FundsBanksSection
          bankAccounts={bankAccounts}
          onRefreshMaster={onRefreshMaster}
          onCreateBankAccount={onCreateBankAccount}
          onEditBankAccount={onEditBankAccount}
        />
      )}

      {subTab === 'cost_items' && (
        <CostItemsSection
          costItems={costItems}
          onRefreshMaster={onRefreshMaster}
          onCreateCostItem={onCreateCostItem}
          onEditCostItem={onEditCostItem}
        />
      )}

      {subTab === 'fixed_assets' && <FixedAssetsSection onOpenOpeningBalance={onOpenOpeningBalance} />}

      {subTab === 'audit_logs' && <AuditLogsSection />}
    </div>
  );
}
