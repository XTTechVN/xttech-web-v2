'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Download } from 'lucide-react';
import { Alert } from '@/components';
import {
  Button,
  Drawer,
  DrawerBody,
  DrawerFooter,
  DrawerHeader,
  TabState,
  Tag,
} from '@/components-remake';
import { downloadStatutoryXml, getStatutoryXmlPreview } from '@/actions';
import { getErrorMessage, showErrorToast, showSuccessToast } from '@/utils';

export interface XmlPreviewDrawerProps {
  isOpen: boolean;
  filingId: number | null;
  canDownloadXml: boolean;
  downloadBlockedReason?: string | null;
  onClose: () => void;
}

export function XmlPreviewDrawer({
  isOpen,
  filingId,
  canDownloadXml,
  downloadBlockedReason,
  onClose,
}: XmlPreviewDrawerProps) {
  const queryClient = useQueryClient();
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['finance', 'statutory', 'xml-preview', filingId],
    queryFn: () => getStatutoryXmlPreview(filingId as number),
    enabled: isOpen && Boolean(filingId),
  });

  const handleCopy = async () => {
    if (!data?.xmlContent) return;
    try {
      await navigator.clipboard.writeText(data.xmlContent);
      setCopied(true);
      showSuccessToast('Đã sao chép nội dung XML HTKK');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showErrorToast('Không thể sao chép vào clipboard');
    }
  };

  const handleDownload = async () => {
    if (!filingId) return;
    setDownloading(true);
    try {
      const res = await downloadStatutoryXml(filingId, data?.filename);
      await queryClient.invalidateQueries({ queryKey: ['finance', 'statutory'] });
      showSuccessToast(`Đã tải XML HTKK: ${res.filename}`);
    } catch (err) {
      showErrorToast(err, 'Không thể xuất file XML HTKK');
    } finally {
      setDownloading(false);
    }
  };

  const title = `Xem trước XML HTKK${data ? ` — ${data.filename}` : ''}`;

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Xem trước XML HTKK" width={880}>
      <DrawerHeader compact title={title} onClose={onClose} />
      <DrawerBody>
        <div className="space-y-3 pt-4">
          {isError && (
            <Alert variant="danger" title="Không thể tạo bản xem trước XML HTKK">
              {getErrorMessage(error)}
            </Alert>
          )}

          <TabState
            loading={isLoading || (isOpen && !data && !isError)}
            error={isError && !data}
            onRetry={() => refetch()}
            empty={false}
            emptyText=""
          >
            {data && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-block border border-slate-200/80 bg-slate-50 p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Tag tone="teal">{data.formCode}</Tag>
                    <Tag tone="blue">{data.circularCode}</Tag>
                    <Tag>{`HTKK ${data.targetHtkkVersion}`}</Tag>
                  </div>
                  <div className="font-mono text-xs text-slate-600">
                    SHA-256: <span className="font-semibold text-slate-900">{data.sha256.slice(0, 20)}...</span>
                  </div>
                </div>

                {!canDownloadXml && downloadBlockedReason && (
                  <Alert variant="warning" title="Chưa thể xuất file XML chính thức">
                    {downloadBlockedReason}
                  </Alert>
                )}

                <pre className="max-h-[60vh] overflow-auto rounded-block border border-slate-800 bg-slate-900 p-3.5 font-mono text-xs leading-relaxed text-emerald-300">
                  {data.xmlContent}
                </pre>
              </>
            )}
          </TabState>
        </div>
      </DrawerBody>
      {data && (
        <DrawerFooter>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Đóng
            </Button>
            <Button
              variant="outline"
              onClick={handleCopy}
              icon={copied ? <Check size={16} /> : <Copy size={16} />}
            >
              {copied ? 'Đã sao chép' : 'Sao chép XML'}
            </Button>
            <Button
              disabled={!canDownloadXml}
              loading={downloading}
              onClick={handleDownload}
              icon={<Download size={16} />}
            >
              Tải xuống .xml
            </Button>
          </div>
        </DrawerFooter>
      )}
    </Drawer>
  );
}
