'use client';

import { useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { ConfirmDelete, IconAction } from '@/components-remake';
import { ORGANIZATION_IMAGE_KIND_MAP, ORGANIZATION_IMAGE_MAX_SIZE, ORGANIZATION_IMAGE_TYPES } from '@/config';
import type { useOrganizationProfile } from '@/hooks/use-organization-profile';
import type { OrganizationImageKind, OrganizationProfileResponse } from '@/types';
import { getFileUrl } from '@/utils';

type ImageMutations = Pick<ReturnType<typeof useOrganizationProfile>, 'uploadImage' | 'removeImage'>;

interface ImageSectionProps extends ImageMutations {
  profile: OrganizationProfileResponse;
  canUpdate: boolean;
}

const KINDS = Object.keys(ORGANIZATION_IMAGE_KIND_MAP) as OrganizationImageKind[];

export function ImageSection({ profile, canUpdate, uploadImage, removeImage }: ImageSectionProps) {
  const [removing, setRemoving] = useState<OrganizationImageKind | null>(null);
  const isBusy = uploadImage.isPending || removeImage.isPending;

  const handlePick = (kind: OrganizationImageKind, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!ORGANIZATION_IMAGE_TYPES.includes(file.type)) return void toast.error('Chỉ nhận ảnh PNG hoặc JPG');
    if (file.size > ORGANIZATION_IMAGE_MAX_SIZE) return void toast.error('Ảnh vượt quá 5MB');
    uploadImage.mutate({ kind, file });
  };

  return (
    <section className="rounded-block border border-slate-200/80 bg-white p-4">
      <h2 className="text-sm font-semibold text-slate-900">Ảnh</h2>
      <p className="mt-0.5 text-xs text-slate-500">PNG hoặc JPG, tối đa 5MB mỗi ảnh.</p>
      <ul className="mt-3 flex flex-col divide-y divide-slate-100">
        {KINDS.map((kind) => {
          const meta = ORGANIZATION_IMAGE_KIND_MAP[kind];
          const path = profile[meta.pathField];
          const isUploading = uploadImage.isPending && uploadImage.variables?.kind === kind;
          return (
            <li key={kind} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <div className="flex size-20 flex-none items-center justify-center overflow-hidden rounded-control border border-slate-200 bg-slate-50">
                {isUploading ? (
                  <Loader2 size={18} className="animate-spin text-primary" aria-label="Đang tải ảnh" />
                ) : path ? (
                  <img src={getFileUrl(path)} alt={meta.label} className="size-full object-contain" />
                ) : (
                  <span className="text-xs text-slate-400">Chưa có</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-800">{meta.label}</p>
                <p className="mt-0.5 text-xs text-slate-500">{meta.hint}</p>
                {canUpdate && (
                  <div className="mt-2 flex items-center gap-1">
                    <label className="relative inline-flex h-11 cursor-pointer items-center gap-2 rounded-control border border-slate-200 px-3 text-sm font-medium text-slate-700 focus-within:ring-2 focus-within:ring-primary/30 md:h-10 md:hover:bg-slate-50">
                      <ImagePlus size={16} aria-hidden="true" />
                      {path ? 'Đổi ảnh' : 'Tải ảnh lên'}
                      <input
                        type="file"
                        accept={ORGANIZATION_IMAGE_TYPES.join(',')}
                        aria-label={`Tải ảnh ${meta.label}`}
                        className="sr-only"
                        disabled={isBusy}
                        onChange={(event) => handlePick(kind, event)}
                      />
                    </label>
                    {path && (
                      <IconAction label={`Xóa ${meta.label}`} danger disabled={isBusy} onClick={() => setRemoving(kind)}>
                        <Trash2 size={16} />
                      </IconAction>
                    )}
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <ConfirmDelete
        isOpen={removing !== null}
        title="Xóa ảnh"
        pending={removeImage.isPending}
        onClose={() => setRemoving(null)}
        onConfirm={() => removing && removeImage.mutate(removing, { onSuccess: () => setRemoving(null) })}
      >
        Xóa ảnh <strong>{removing ? ORGANIZATION_IMAGE_KIND_MAP[removing].label : ''}</strong>? Chứng từ xuất sau đó sẽ
        không còn ảnh này.
      </ConfirmDelete>
    </section>
  );
}
