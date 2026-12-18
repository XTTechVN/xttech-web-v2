// Tệp đang soạn ở ô nhập của trợ lý: kiểm phía máy khách, tải lên ngay khi chọn, gỡ tệp chưa gửi
import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteAssistantAttachment, uploadAssistantAttachment } from '@/actions/assistant';
import {
  ASSISTANT_ATTACHMENT_MAX_COUNT,
  ASSISTANT_ATTACHMENT_MAX_DOC_BYTES,
  ASSISTANT_ATTACHMENT_MAX_IMAGE_BYTES,
  ASSISTANT_DOC_EXTENSIONS,
  ASSISTANT_IMAGE_EXTENSIONS,
} from '@/config/assistant';
import { assistantErrorMessage } from '@/utils/assistant';
import type { AssistantAttachment, AssistantAttachmentKind } from '@/types';

export interface PendingAttachment {
  localId: string;
  name: string;
  kind: AssistantAttachmentKind;
  size: number;
  status: 'uploading' | 'ready' | 'error';
  progress: number;
  error: string;
  /** Có khi tải lên xong */
  attachment?: AssistantAttachment;
  /** Ảnh xem trước tại máy (HEIC trình duyệt không hiển thị được) */
  previewUrl?: string;
}

const extensionOf = (name: string) => name.split('.').pop()?.toLowerCase() ?? '';
const mb = (bytes: number) => bytes / (1024 * 1024);

/** Trả lỗi bằng tiếng Việt, rỗng nếu tệp dùng được */
export function checkAssistantFile(file: File): string {
  const ext = extensionOf(file.name);
  const isImage = ASSISTANT_IMAGE_EXTENSIONS.includes(ext);
  if (!isImage && !ASSISTANT_DOC_EXTENSIONS.includes(ext)) return `"${file.name}": chỉ nhận ảnh và tài liệu ${ASSISTANT_DOC_EXTENSIONS.join(', ')}.`;
  const cap = isImage ? ASSISTANT_ATTACHMENT_MAX_IMAGE_BYTES : ASSISTANT_ATTACHMENT_MAX_DOC_BYTES;
  if (file.size > cap) return `"${file.name}": quá ${mb(cap)} MB.`;
  if (file.size === 0) return `"${file.name}": tệp rỗng.`;
  return '';
}

export function useAssistantAttachments() {
  const [items, setItems] = useState<PendingAttachment[]>([]);
  const [notice, setNotice] = useState('');
  const itemsRef = useRef<PendingAttachment[]>([]);
  const controllers = useRef(new Map<string, AbortController>());
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const patch = useCallback((localId: string, change: Partial<PendingAttachment>) => {
    setItems((list) => list.map((item) => (item.localId === localId ? { ...item, ...change } : item)));
  }, []);

  const upload = useCallback(
    async (localId: string, file: File) => {
      const controller = new AbortController();
      controllers.current.set(localId, controller);
      try {
        const attachment = await uploadAssistantAttachment(file, {
          signal: controller.signal,
          onProgress: (progress) => patch(localId, { progress }),
        });
        // Người dùng đã gỡ trong lúc tải: xóa luôn bản vừa tạo ở máy chủ
        if (!itemsRef.current.some((item) => item.localId === localId)) {
          void deleteAssistantAttachment(attachment.id).catch(() => undefined);
          return;
        }
        patch(localId, { status: 'ready', progress: 100, attachment });
      } catch (error) {
        if (controller.signal.aborted) return;
        patch(localId, { status: 'error', error: assistantErrorMessage(error, 'Không tải được tệp.') });
      } finally {
        controllers.current.delete(localId);
      }
    },
    [patch],
  );

  /** Trả `localId` của các tệp được nhận */
  const add = useCallback(
    (files: File[]) => {
      const messages: string[] = [];
      const room = ASSISTANT_ATTACHMENT_MAX_COUNT - itemsRef.current.length;
      const accepted: File[] = [];
      for (const file of files) {
        const problem = checkAssistantFile(file);
        if (problem) messages.push(problem);
        else if (accepted.length >= room) {
          messages.push(`Chỉ đính kèm tối đa ${ASSISTANT_ATTACHMENT_MAX_COUNT} tệp mỗi tin.`);
          break;
        } else accepted.push(file);
      }
      setNotice(messages.join(' '));
      return accepted.map((file) => {
        const localId = crypto.randomUUID();
        const isImage = ASSISTANT_IMAGE_EXTENSIONS.includes(extensionOf(file.name));
        const entry: PendingAttachment = {
          localId,
          name: file.name,
          kind: isImage ? 'image' : 'document',
          size: file.size,
          status: 'uploading',
          progress: 0,
          error: '',
          previewUrl: isImage ? URL.createObjectURL(file) : undefined,
        };
        // Cập nhật ref ngay để lần gọi liền sau tính đúng số tệp còn chỗ
        itemsRef.current = [...itemsRef.current, entry];
        setItems(itemsRef.current);
        void upload(localId, file);
        return localId;
      });
    },
    [upload],
  );

  const revoke = (item: PendingAttachment) => item.previewUrl && URL.revokeObjectURL(item.previewUrl);

  const remove = useCallback((localId: string) => {
    const item = itemsRef.current.find((i) => i.localId === localId);
    if (!item) return;
    controllers.current.get(localId)?.abort();
    if (item.attachment) void deleteAssistantAttachment(item.attachment.id).catch(() => undefined);
    revoke(item);
    setItems((list) => list.filter((i) => i.localId !== localId));
    setNotice('');
  }, []);

  /** Sau khi tin đã gửi: tệp thuộc về tin, không xóa ở máy chủ */
  const reset = useCallback(() => {
    itemsRef.current.forEach(revoke);
    setItems([]);
    setNotice('');
  }, []);

  useEffect(() => {
    const running = controllers.current;
    return () => {
      running.forEach((c) => c.abort());
      itemsRef.current.forEach(revoke);
    };
  }, []);

  const ready = items.flatMap((item) => (item.status === 'ready' && item.attachment ? [item.attachment] : []));
  return {
    items,
    ready,
    isUploading: items.some((item) => item.status === 'uploading'),
    hasError: items.some((item) => item.status === 'error'),
    notice,
    add,
    remove,
    reset,
  };
}
