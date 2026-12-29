'use client';

import { useState } from 'react';
import { Button, TabState } from '@/components-remake';
import type { OrganizationProfileResponse, OrganizationTextFields } from '@/types';
import { useOrganizationProfile } from '@/hooks/use-organization-profile';
import { toFormValues, toProfileInput, type ProfileFormValues } from '@/utils/organization-profile-form';
import { ImageSection } from './image-section';
import { LetterheadPreview } from './letterhead-preview';
import { ProfileForm } from './profile-form';

export function OrganizationProfileView({ canUpdate }: { canUpdate: boolean }) {
  const { query, save, uploadImage, removeImage } = useOrganizationProfile();

  return (
    <TabState
      loading={query.isLoading}
      error={query.isError}
      onRetry={() => void query.refetch()}
      empty={false}
      emptyText=""
    >
      {query.data && (
        <ProfileContent
          profile={query.data}
          canUpdate={canUpdate}
          save={save}
          uploadImage={uploadImage}
          removeImage={removeImage}
        />
      )}
    </TabState>
  );
}

type ProfileMutations = Pick<ReturnType<typeof useOrganizationProfile>, 'save' | 'uploadImage' | 'removeImage'>;

interface ProfileContentProps extends ProfileMutations {
  profile: OrganizationProfileResponse;
  canUpdate: boolean;
}

function ProfileContent({ profile, canUpdate, save, uploadImage, removeImage }: ProfileContentProps) {
  // Chỉ giữ các ô người dùng đã sửa; tải ảnh không làm mất chữ đang nhập
  const [edits, setEdits] = useState<Partial<ProfileFormValues>>({});

  const saved = toFormValues(profile);
  const values: ProfileFormValues = { ...saved, ...edits };
  const isDirty = (Object.keys(edits) as (keyof OrganizationTextFields)[]).some((key) => edits[key] !== saved[key]);
  const input = toProfileInput(values);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canUpdate || !isDirty) return;
    save.mutate(input, { onSuccess: () => setEdits({}) });
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
      <form onSubmit={handleSubmit} noValidate className="rounded-block border border-slate-200/80 bg-white p-4 md:p-5">
        {!canUpdate && (
          <p className="mb-4 text-xs text-slate-500">Bạn chỉ có quyền xem, không chỉnh sửa được thông tin này.</p>
        )}
        <ProfileForm
          values={values}
          readOnly={!canUpdate || save.isPending}
          onChange={(key, value) => setEdits((prev) => ({ ...prev, [key]: value }))}
        />
        {canUpdate && (
          <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" disabled={!isDirty || save.isPending} onClick={() => setEdits({})}>
              Hoàn tác
            </Button>
            <Button type="submit" disabled={!isDirty} loading={save.isPending}>
              Lưu thông tin
            </Button>
          </div>
        )}
      </form>

      <div className="flex min-w-0 flex-col gap-4">
        <ImageSection profile={profile} canUpdate={canUpdate} uploadImage={uploadImage} removeImage={removeImage} />
        <LetterheadPreview seller={{ ...input, logoPath: profile.logoPath }} />
      </div>
    </div>
  );
}
