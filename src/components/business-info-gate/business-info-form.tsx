'use client';

import { useState } from 'react';
import { getOrganizationProfile } from '@/actions';
import { Input, Skeleton } from '@/components';
import { Button, DrawerBody, DrawerFooter, DrawerHeader } from '@/components-remake';
import { BUSINESS_INFO_FIELDS, BUSINESS_INFO_TEXT as TEXT } from '@/config/organization-profile';
import { useOrganizationProfile } from '@/hooks/use-organization-profile';
import type { BusinessInfoStage } from '@/types';
import { getErrorMessage } from '@/utils/error';
import {
  toFormValues,
  toProfileInput,
  validateBusinessInfo,
  type BusinessInfoErrors,
  type ProfileFormValues,
} from '@/utils/organization-profile-form';

interface BusinessInfoFormProps {
  stage: BusinessInfoStage;
  onSnooze: () => void;
  onSignOut: () => void;
  /** Hệ thống lỗi: cho vào phần mềm trong phiên này */
  onSkip: () => void;
  onSaved: () => void;
}

interface Failure {
  /** invalid: sửa được trong form; system: cần lối thoát */
  kind: 'invalid' | 'system';
  message: string;
}

// Chỉ mount khi popup mở: hook hồ sơ gọi API cần quyền `org_profile:read`
export function BusinessInfoForm({ stage, onSnooze, onSignOut, onSkip, onSaved }: BusinessInfoFormProps) {
  const { query, save } = useOrganizationProfile();
  // Chỉ giữ các ô người dùng đã sửa
  const [edits, setEdits] = useState<Partial<ProfileFormValues>>({});
  const [errors, setErrors] = useState<BusinessInfoErrors>({});
  const [failure, setFailure] = useState<Failure | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const values = query.data ? { ...toFormValues(query.data), ...edits } : null;
  const loadFailed = !values && (query.isError || query.fetchStatus === 'paused');
  const systemFailed = loadFailed || failure?.kind === 'system';

  const submit = async () => {
    if (!values || submitting) return;
    const invalid = validateBusinessInfo(values);
    setErrors(invalid);
    setFailure(null);
    if (Object.keys(invalid).length > 0) return;

    setSubmitting(true);
    try {
      // PUT ghi đè toàn bộ trường chữ: lấy bản mới nhất rồi chỉ đè những ô người dùng đã sửa
      const merged = { ...toFormValues(await getOrganizationProfile()), ...edits };
      const latestInvalid = validateBusinessInfo(merged);
      if (Object.keys(latestInvalid).length > 0) {
        setErrors(latestInvalid);
        void query.refetch();
        return;
      }
      await save.mutateAsync(toProfileInput(merged));
      onSaved();
    } catch (err) {
      const status = (err as { response?: { status?: number } }).response?.status;
      setFailure({ kind: status === 422 ? 'invalid' : 'system', message: getErrorMessage(err, TEXT.saveError) });
    } finally {
      setSubmitting(false);
    }
  };

  const retry = () => {
    if (loadFailed) void query.refetch();
    else void submit();
  };

  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <DrawerHeader compact title={TEXT.title} onClose={stage === 'remind' ? onSnooze : undefined} />
      <DrawerBody>
        <div className="flex flex-col gap-3 pt-4">
          <p className="text-sm text-slate-600">{TEXT.intro[stage]}</p>
          {values &&
            BUSINESS_INFO_FIELDS.map((field) => (
              <Input
                key={field.key}
                id={`business-info-${field.key}`}
                label={field.label}
                type={field.type ?? 'text'}
                maxLength={field.maxLength}
                placeholder={field.placeholder}
                required
                readOnly={submitting}
                className="h-11 md:h-10"
                fullWidth
                value={values[field.key]}
                error={errors[field.key]}
                onChange={(event) => {
                  const { value } = event.target;
                  setEdits((prev) => ({ ...prev, [field.key]: value }));
                  setErrors((prev) => ({ ...prev, [field.key]: undefined }));
                }}
              />
            ))}
          {!values && !loadFailed && (
            <div className="flex flex-col gap-3" aria-busy="true">
              {BUSINESS_INFO_FIELDS.map((field) => (
                <Skeleton key={field.key} className="h-16 w-full rounded-control" />
              ))}
            </div>
          )}
          {(loadFailed || failure) && (
            <p role="alert" className="text-sm text-red-600">
              {loadFailed ? TEXT.loadError : failure?.message}
            </p>
          )}
        </div>
      </DrawerBody>
      <DrawerFooter>
        <div className="flex flex-wrap justify-end gap-2">
          {systemFailed ? (
            <>
              <Button variant="ghost" onClick={onSkip}>
                {TEXT.skip}
              </Button>
              <Button variant="outline" onClick={onSignOut}>
                {TEXT.signOut}
              </Button>
              <Button className="flex-1" loading={submitting} onClick={retry}>
                {TEXT.retry}
              </Button>
            </>
          ) : (
            <>
              {(stage === 'required' || !values) && (
                <Button variant="outline" onClick={onSignOut}>
                  {TEXT.signOut}
                </Button>
              )}
              {stage === 'remind' && (
                <Button variant="outline" onClick={onSnooze}>
                  {TEXT.snooze}
                </Button>
              )}
              <Button type="submit" className="flex-1" disabled={!values} loading={submitting}>
                {TEXT.save}
              </Button>
            </>
          )}
        </div>
      </DrawerFooter>
    </form>
  );
}
