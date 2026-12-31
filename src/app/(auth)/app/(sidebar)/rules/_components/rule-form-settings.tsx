'use client';

import { useFormState, useWatch, type UseFormReturn } from 'react-hook-form';
import { Checkbox, Input, MultiSelect, Textarea } from '@/components';
import { DrawerSection, Select } from '@/components-remake';
import { DOCUMENT_TYPE_MAP, RULE_FILTER_TYPES } from '@/types';
import type { useRulesShareOptions } from '../_hooks/use-rules-share-options';
import type { RuleFormValues } from '../_hooks/use-rule-save';
import { SCOPE_OPTIONS } from '../_utils/rules-constants';

interface Props {
  form: UseFormReturn<RuleFormValues>;
  options: ReturnType<typeof useRulesShareOptions>;
  /** Văn bản tạm ngừng: không đổi được loại, phạm vi, người nhận, người duyệt */
  isSuspended: boolean;
}

const TYPE_OPTIONS = RULE_FILTER_TYPES.map((key) => ({ value: key, label: DOCUMENT_TYPE_MAP[key].label }));

// Khối "Phát hành" của form soạn / sửa văn bản
export function RuleFormSettings({ form, options, isSuspended }: Props) {
  const { control, register, setValue, clearErrors } = form;
  const { errors } = useFormState({ control });
  const [documentType, shareScope, approverId, deptIds, userIds, requiresAcknowledgement] = useWatch({
    control,
    name: ['documentType', 'shareScope', 'approverId', 'recipientDepartmentIds', 'recipientUserIds', 'requiresAcknowledgement'],
  });

  return (
    <section className="rounded-block border border-slate-200 bg-white p-4">
      <DrawerSection title="Phát hành">
        <div className="flex flex-col gap-4">
          {!isSuspended && (
            <>
              <Select
                label="Loại văn bản *"
                value={documentType}
                options={TYPE_OPTIONS}
                onChange={(v) => setValue('documentType', v, { shouldValidate: true })}
              />
              <Select
                label="Phạm vi phát hành *"
                value={shareScope}
                options={SCOPE_OPTIONS}
                onChange={(v) => {
                  setValue('shareScope', v as RuleFormValues['shareScope'], { shouldValidate: true });
                  clearErrors(['recipientDepartmentIds', 'recipientUserIds']);
                }}
              />
              {shareScope === 'department' && (
                <MultiSelect
                  label="Phòng ban nhận *"
                  options={options.departmentOptions}
                  value={deptIds ?? []}
                  onChange={(val) => {
                    setValue('recipientDepartmentIds', val);
                    if (val.length > 0) clearErrors('recipientDepartmentIds');
                  }}
                  placeholder="Chọn phòng ban..."
                  searchPlaceholder="Tìm phòng ban..."
                  fullWidth
                />
              )}
              {shareScope === 'user' && (
                <MultiSelect
                  label="Cá nhân nhận *"
                  options={options.employeeOptions}
                  value={userIds ?? []}
                  onChange={(val) => {
                    setValue('recipientUserIds', val);
                    if (val.length > 0) clearErrors('recipientUserIds');
                  }}
                  placeholder="Chọn nhân sự..."
                  searchPlaceholder="Tìm tên hoặc email..."
                  fullWidth
                />
              )}
              <div>
                <Select
                  label="Người phê duyệt"
                  value={approverId ?? ''}
                  options={options.approverOptions}
                  placeholder="Chọn người phê duyệt"
                  clearLabel="Chưa chỉ định"
                  onChange={(v) => {
                    setValue('approverId', v, { shouldValidate: true });
                    if (v) clearErrors('approverId');
                  }}
                />
                {errors.approverId?.message && <p className="mt-1 text-sm text-red-600">{errors.approverId.message}</p>}
              </div>
            </>
          )}
          <Input label="Hết hiệu lực (không bắt buộc)" type="date" fullWidth {...register('expirationDate')} />
          <Textarea label="Trích yếu" rows={3} fullWidth {...register('summary')} placeholder="Mục đích, nội dung chính..." />
          <Checkbox
            label="Yêu cầu người nhận xác nhận “đã đọc và hiểu”"
            checked={requiresAcknowledgement}
            onChange={(e) => setValue('requiresAcknowledgement', e.target.checked)}
          />
        </div>
      </DrawerSection>
    </section>
  );
}
