'use client';

import { useRef, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { Button, Drawer, DrawerBody, DrawerFooter, DrawerHeader, DrawerSection, TabState } from '@/components-remake';
import { importBankStatement, previewBankStatement } from '@/actions/finance/bank-statement';
import { useCan } from '@/hooks';
import { getErrorMessage, showErrorToast, showSuccessToast } from '@/utils/error';
import type { BankAccount, BankStatementMapping } from '@/types';
import { ImportMappingForm } from './import-mapping-form';
import { ImportPreviewResult } from './import-preview';
import { STATEMENT_QUERY_KEY } from './statement.utils';

interface ImportDrawerProps {
  bank: BankAccount;
  isOpen: boolean;
  onClose: () => void;
}

export function ImportDrawer({ bank, isOpen, onClose }: ImportDrawerProps) {
  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Nhập sao kê" width={880}>
      {/* Gỡ khi đóng để lần mở sau bắt đầu lại từ đầu */}
      {isOpen && <ImportContent bank={bank} onClose={onClose} />}
    </Drawer>
  );
}

function ImportContent({ bank, onClose }: { bank: BankAccount; onClose: () => void }) {
  const { can } = useCan();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<{ file: File; seq: number } | null>(null);
  const [sheetName, setSheetName] = useState<string | undefined>(undefined);
  const [mapping, setMapping] = useState<BankStatementMapping | undefined>(undefined);
  const file = picked?.file ?? null;

  const preview = useQuery({
    queryKey: [...STATEMENT_QUERY_KEY, 'preview', bank.id, picked?.seq, sheetName ?? null, mapping ?? null],
    queryFn: () => previewBankStatement(picked!.file, { bankAccountId: bank.id, sheetName, mapping }),
    enabled: Boolean(picked) && can('finance_voucher:create'),
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
  const data = picked ? preview.data : undefined;
  const busy = preview.isFetching;

  const commit = useMutation({
    mutationFn: () =>
      importBankStatement(file!, {
        bankAccountId: bank.id,
        sheetName: data?.sheetName,
        mapping: data?.mapping ?? mapping,
      }),
    onSuccess: async (result) => {
      showSuccessToast(`Đã nhập ${result.importedCount} dòng, bỏ qua ${result.skippedCount} dòng.`);
      onClose();
      await queryClient.invalidateQueries({ queryKey: [...STATEMENT_QUERY_KEY, 'lines'] });
      await queryClient.invalidateQueries({ queryKey: [...STATEMENT_QUERY_KEY, 'summary'] });
      await queryClient.invalidateQueries({ queryKey: [...STATEMENT_QUERY_KEY, 'imports'] });
    },
    onError: (err) => showErrorToast(err, 'Không thể nhập sao kê'),
  });

  const canCommit = Boolean(data && !busy && data.validCount > 0 && data.errorCount === 0);

  return (
    <>
      <DrawerHeader compact title={`Nhập sao kê ${bank.bankCode} - ${bank.accountNumber}`} onClose={onClose} />
      <DrawerBody>
        <div className="pt-3">
          <DrawerSection title="1. Chọn tệp">
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.csv,.xls"
              className="hidden"
              aria-label="Chọn tệp sao kê"
              onChange={(e) => {
                const next = e.target.files?.[0];
                e.target.value = '';
                if (!next) return;
                setPicked((prev) => ({ file: next, seq: (prev?.seq ?? 0) + 1 }));
                setSheetName(undefined);
                setMapping(undefined);
              }}
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" icon={<Upload size={16} />} onClick={() => inputRef.current?.click()}>
                {file ? 'Chọn tệp khác' : 'Chọn tệp sao kê'}
              </Button>
              <span className="min-w-0 text-sm text-slate-600 [overflow-wrap:anywhere]">
                {file?.name ?? 'Excel (.xlsx) hoặc CSV, tối đa 5 MB và 5.000 dòng.'}
              </span>
            </div>
          </DrawerSection>

          {picked && preview.isLoading && (
            <div className="mt-4">
              <TabState loading empty={false} emptyText="">
                {null}
              </TabState>
            </div>
          )}
          {picked && preview.isError && (
            <p role="alert" className="mt-4 rounded-control bg-red-50 px-3 py-2 text-sm text-red-700">
              {getErrorMessage(preview.error, 'Không đọc được tệp.')}
            </p>
          )}

          {data && (
            <>
              <ImportMappingForm
                key={picked?.seq}
                preview={data}
                requested={mapping}
                onSheet={(next) => {
                  setSheetName(next);
                  setMapping(undefined);
                }}
                onMapping={(next) => {
                  setSheetName(data.sheetName);
                  setMapping(next);
                }}
              />
              <div className={busy ? 'opacity-60' : undefined} aria-busy={busy}>
                <ImportPreviewResult preview={data} />
              </div>
            </>
          )}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={commit.isPending}>
            Hủy
          </Button>
          <Button loading={commit.isPending} disabled={!canCommit} onClick={() => commit.mutate()}>
            Nhập sao kê
          </Button>
        </div>
      </DrawerFooter>
    </>
  );
}
