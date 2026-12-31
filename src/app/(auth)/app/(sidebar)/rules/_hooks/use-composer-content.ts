'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { extractComposerBodyFromHtml } from '@/config/document-templates';
import type { DocumentItem } from '@/types';
import { api, getFileExtension, getFileUrl } from '@/utils';
import { fetchPublicFile, isPublicFileUrl } from '@/utils/fetch-public-file';

const loadBody = async (url: string): Promise<string> => {
  const html = isPublicFileUrl(url)
    ? new TextDecoder().decode(await fetchPublicFile(url))
    : (await api.get<string>(url, { responseType: 'text' })).data;
  const body = typeof html === 'string' && html.trim() ? extractComposerBodyFromHtml(html) : '';
  if (!body.trim()) throw new Error('Tệp nội dung rỗng');
  return body;
};

// Nội dung trình soạn thảo A4. Văn bản đã có tệp HTML thì chưa tải được nội dung cũ = chưa được lưu (tránh ghi đè bằng mẫu).
export function useComposerContent(doc: DocumentItem | null, templateHtml: string) {
  const version = doc?.currentVersion;
  const ext = getFileExtension(version?.fileName || '').toLowerCase();
  const needsLoad = ext === 'html' || ext === 'htm';
  const url = needsLoad ? version?.downloadUrl || (version?.filePath ? getFileUrl(version.filePath) : '') : '';
  const query = useQuery({
    queryKey: ['rule-composer-content', version?.id],
    queryFn: () => loadBody(url!),
    enabled: Boolean(url),
    staleTime: Infinity,
    gcTime: 0,
  });
  const [edited, setEdited] = useState<string | null>(null);

  return {
    html: edited ?? query.data ?? templateHtml,
    setHtml: setEdited,
    isReady: !needsLoad || edited !== null || query.data !== undefined,
    isLoading: query.isFetching,
    retry: query.refetch,
  };
}
