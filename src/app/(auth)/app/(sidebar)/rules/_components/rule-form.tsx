'use client';

import { useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FilePen, FileUp } from 'lucide-react';
import { Input, Skeleton } from '@/components';
import { Button, Chip } from '@/components-remake';
import { OnlineA4Composer } from '@/components/documents/composer/online-a4-composer';
import { buildAdministrativeA4Html, createHtmlDocumentFile, getTemplateByDocType } from '@/config/document-templates';
import { useCan } from '@/hooks';
import { useAuthStore } from '@/stores';
import type { DocumentItem } from '@/types';
import { getFileExtension, invalidateDocumentQueries, RULES_QUERY_KEYS } from '@/utils';
import { cn } from '@/utils/cn';
import queryClient from '@/utils/query';
import { useComposerContent } from '../_hooks/use-composer-content';
import { useRulesShareOptions } from '../_hooks/use-rules-share-options';
import { useRuleSave, type RuleFormValues, type RuleSaveActionMode } from '../_hooks/use-rule-save';
import { buildDefaults, ruleSchema } from '../_utils/rule-form-schema';
import { RuleFilePicker } from './rule-file-picker';
import { RuleFormActions } from './rule-form-actions';
import { RuleFormSettings } from './rule-form-settings';

interface Props {
  document: DocumentItem | null;
  supersedingDoc?: DocumentItem | null;
  onSaved: () => void;
}

const BLOCK = 'rounded-block border border-slate-200 bg-white p-4';
const RULE_FORM_ID = 'rule-form';

// Form soạn / sửa văn bản (dài, nhiều hành động nên là trang riêng): thanh nút cố định đáy
export function RuleForm({ document: doc, supersedingDoc, onSaved }: Props) {
  const user = useAuthStore((s) => s.user);
  const isManager = useCan().can('document:publish');
  const existingExt = getFileExtension(doc?.currentVersion?.fileName || '').toLowerCase();
  const isExistingHtml = !doc || existingExt === 'html' || existingExt === 'htm';
  const [authorMode, setAuthorMode] = useState<'compose' | 'upload'>(isExistingHtml ? 'compose' : 'upload');
  const content = useComposerContent(doc, getTemplateByDocType(doc?.documentType || supersedingDoc?.documentType || 'regulation').defaultBodyHtml);
  const composerHtml = content.html;
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const isSuspended = doc?.status === 'suspended';
  const actionModeRef = useRef<RuleSaveActionMode>(isSuspended ? 'revise' : 'draft');
  const options = useRulesShareOptions(true, user?.id);
  const form = useForm<RuleFormValues>({
    resolver: zodResolver(ruleSchema),
    defaultValues: buildDefaults(doc, supersedingDoc),
  });
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    setError,
    control,
    formState: { errors },
  } = form;

  const saveMutation = useRuleSave(() => {
    queryClient.invalidateQueries({ queryKey: RULES_QUERY_KEYS.root });
    invalidateDocumentQueries(queryClient);
    onSaved();
  });

  const [currentDocType, currentTitle, currentSummary, currentApproverId] = useWatch({
    control,
    name: ['documentType', 'title', 'summary', 'approverId'],
  });
  const selectedApproverLabel = useMemo(() => {
    const found = options.approverOptions.find((o) => String(o.value) === String(currentApproverId));
    return found ? found.label.replace(/\s*\([^)]*\)\s*$/, '') : undefined;
  }, [options.approverOptions, currentApproverId]);
  // Sửa văn bản có sẵn: giữ tên người soạn gốc, không lấy người đang đăng nhập
  const creatorName = doc ? doc.createdBy?.fullName : user?.fullName || user?.email;
  const approverName = isSuspended ? doc?.approver?.fullName : selectedApproverLabel;
  // Đang tạm ngừng: giữ ngày hiệu lực cũ trên thân văn bản (ngày mới chọn lúc ban hành lại)
  const effectiveDate = isSuspended ? doc?.effectiveDate : undefined;
  const isLocked = authorMode === 'compose' && !content.isReady;

  const onValid = (values: RuleFormValues) => {
    if (isLocked) return;
    let targetFile: File | null = file;
    if (authorMode === 'compose') {
      if (!composerHtml.replace(/<[^>]+>/g, '').trim()) {
        return void setFileError('Vui lòng nhập nội dung văn bản trên trình soạn thảo A4');
      }
      const fullA4Html = buildAdministrativeA4Html({
        title: values.title,
        code: doc?.code,
        documentType: values.documentType,
        summary: values.summary,
        bodyHtml: composerHtml,
        creatorName,
        approverName: approverName || (actionModeRef.current === 'publish_now' ? user?.fullName : undefined),
        effectiveDate,
      });
      targetFile = createHtmlDocumentFile(fullA4Html, doc?.code || values.title);
    } else if (!doc && !file) {
      return void setFileError('Vui lòng chọn tệp văn bản đính kèm');
    }
    const mode = actionModeRef.current;
    if (mode === 'submit' && !values.approverId) {
      return void setError('approverId', { message: 'Vui lòng chọn người phê duyệt để gửi duyệt (hoặc bấm "Lưu nháp")' });
    }
    if (mode === 'submit' || mode === 'publish_now') {
      if (values.shareScope === 'department' && (!values.recipientDepartmentIds || values.recipientDepartmentIds.length === 0)) {
        return void setError('recipientDepartmentIds', { message: 'Vui lòng chọn ít nhất một phòng ban nhận' });
      }
      if (values.shareScope === 'user' && (!values.recipientUserIds || values.recipientUserIds.length === 0)) {
        return void setError('recipientUserIds', { message: 'Vui lòng chọn ít nhất một cá nhân nhận' });
      }
    }
    saveMutation.mutate({ values, file: targetFile, existingDoc: doc, actionMode: mode });
  };

  return (
    <form
      id={RULE_FORM_ID}
      onSubmit={(e) => handleSubmit(onValid)(e)}
      className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div className="flex min-w-0 flex-col gap-4">
        <section className={BLOCK}>
          <Input label="Tiêu đề *" fullWidth {...register('title')} error={errors.title?.message} />
        </section>

        <section className={cn(BLOCK, 'flex flex-col gap-4')}>
          <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2">
            {[
              { id: 'compose' as const, icon: FilePen, label: 'Soạn trực tuyến' },
              { id: 'upload' as const, icon: FileUp, label: 'Tải tệp lên' },
            ].map(({ id, icon: Icon, label }) => (
              <Chip
                key={id}
                selected={authorMode === id}
                onClick={() => {
                  setAuthorMode(id);
                  setFileError(null);
                }}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Icon size={16} aria-hidden="true" />
                  {label}
                </span>
              </Chip>
            ))}
          </div>

          {isLocked ? (
            content.isLoading ? (
              <Skeleton className="h-96 w-full rounded-block" />
            ) : (
              <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
                <p className="text-sm text-slate-600">
                  Không tải được nội dung cũ nên chưa thể lưu. Thử lại, hoặc chọn “Tải tệp lên” để thay bằng tệp khác.
                </p>
                <Button variant="outline" onClick={() => content.retry()}>
                  Thử lại
                </Button>
              </div>
            )
          ) : authorMode === 'compose' ? (
            <OnlineA4Composer
              title={currentTitle}
              code={doc?.code}
              documentType={currentDocType}
              summary={currentSummary}
              bodyHtml={composerHtml}
              creatorName={creatorName}
              approverName={approverName}
              effectiveDate={effectiveDate}
              error={fileError}
              onChangeBody={(html) => {
                content.setHtml(html);
                if (fileError) setFileError(null);
              }}
            />
          ) : (
            <RuleFilePicker
              file={file}
              existingFileName={doc?.currentVersion?.fileName}
              isRequired={!doc}
              error={fileError}
              onChange={(selected) => {
                setFile(selected);
                setFileError(null);
                if (selected && !getValues('title')) setValue('title', selected.name.replace(/\.[^/.]+$/, ''));
              }}
            />
          )}
        </section>
      </div>

      <aside className="max-lg:contents lg:flex lg:flex-col lg:gap-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto">
        <RuleFormSettings form={form} options={options} isSuspended={isSuspended} />
        <RuleFormActions
          isManager={isManager}
          isSuspended={isSuspended}
          isSaving={saveMutation.isPending}
          activeMode={saveMutation.variables?.actionMode}
          isLocked={isLocked}
          onPick={(mode) => {
            actionModeRef.current = mode;
          }}
        />
      </aside>
    </form>
  );
}
