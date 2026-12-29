'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  deleteOrganizationImage,
  getOrganizationProfile,
  updateOrganizationProfile,
  uploadOrganizationImage,
} from '@/actions';
import { useMeStore } from '@/stores/useMeStore';
import type { OrganizationImageKind, OrganizationProfileInput, OrganizationProfileResponse } from '@/types';
import { showErrorToast } from '@/utils';
import queryClient from '@/utils/query';

const PROFILE_KEY = ['organization_profile'];

// Chứng từ đang cache có kèm thông tin bên bán nên phải tải lại khi hồ sơ đổi
const DOCUMENT_KEYS = [
  'project_quotation_sheet',
  'project_positions',
  'production_order_sheets',
  'project_contracts',
  'contract_seller_info',
];

const applyProfile = (profile: OrganizationProfileResponse) => {
  queryClient.setQueryData(PROFILE_KEY, profile);
  DOCUMENT_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: [key] }));
};

export function useOrganizationProfile() {
  const query = useQuery({ queryKey: PROFILE_KEY, queryFn: getOrganizationProfile });

  const save = useMutation({
    mutationFn: (data: OrganizationProfileInput) => updateOrganizationProfile(data),
    onSuccess: (profile) => {
      applyProfile(profile);
      toast.success('Đã lưu thông tin doanh nghiệp');
      // Backend quyết định còn phải nhắc bổ sung thông tin doanh nghiệp không
      void useMeStore.getState().load();
    },
    onError: (err) => showErrorToast(err, 'Không thể lưu thông tin doanh nghiệp'),
  });

  const uploadImage = useMutation({
    mutationFn: ({ kind, file }: { kind: OrganizationImageKind; file: File }) => uploadOrganizationImage(kind, file),
    onSuccess: (profile) => {
      applyProfile(profile);
      toast.success('Đã tải ảnh lên');
    },
    onError: (err) => showErrorToast(err, 'Không thể tải ảnh lên'),
  });

  const removeImage = useMutation({
    mutationFn: (kind: OrganizationImageKind) => deleteOrganizationImage(kind),
    onSuccess: (profile) => {
      applyProfile(profile);
      toast.success('Đã xóa ảnh');
    },
    onError: (err) => showErrorToast(err, 'Không thể xóa ảnh'),
  });

  return { query, save, uploadImage, removeImage };
}
