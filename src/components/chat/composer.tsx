'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { AtSign, Ellipsis, ImagePlus, Mic, Paperclip, SendHorizontal, SquareSlash, Sticker } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { createPortal } from 'react-dom';
import { cn } from '@/utils/cn';
import { pastedImages } from '@/utils/chat-clipboard';
import { tapFeedback } from '@/utils/native-keyboard';
import { NativeMedia } from '@/utils/native-media';
import type { ChatItemKind, ChatItemRef, ChatLinkPreview, ChatMention, ChatProjectRef, ChatReplyRef, ChatRich } from '@/types';
import { ContextBar, ItemChip, ProjectChip, replyBarProps } from './composer-bars';
import { MediaPickerPanel, usePickedMedia } from './media-picker';
import { LinkPreviewBar } from './link-preview';
import { useLinkPreview, type LoadLinkPreview } from './use-link-preview';
import { FileDropZone } from './file-drop-zone';
import { StagedStrip, useStagedFiles, type Staged } from './composer-staged';
import { ImageEditor } from './image-editor';
import { SuggestPopup } from './suggest-popup';
import { useSuggest, type Mentionable, type SuggestItem } from './use-suggest';
import { RecordingBar, useVoiceRecorder, voiceSupported, type VoiceResult } from './voice-recorder';

const MAX_CHARS = 2000;

interface Props {
  disabled?: boolean;
  disabledReason?: string;
  error?: string;
  /** Gửi thành công thì xóa ô nhập; ném lỗi thì giữ nguyên nội dung để thử lại. `rich` gồm người được tag và dự án đính kèm */
  onSend: (text: string, rich: ChatRich) => Promise<void>;
  /** Đang sửa một tin: ô nhập có sẵn nội dung cũ, Gửi thành Lưu, Esc hoặc X để hủy. Đổi tin sửa thì đổi `key` của Composer */
  editing?: { initialText: string; mentions?: ChatMention[]; onSave: (text: string, mentions: ChatMention[]) => Promise<void>; onCancel: () => void };
  /** Có thì hiện nút chọn ảnh/tệp. Tệp chỉ được gửi khi bấm Gửi (sau khi xem trước). Ném lỗi khi gửi tệp lỗi (lỗi hiện ở `error` do nơi gọi đặt); hủy qua `signal` */
  onAttach?: (file: File, options: { onProgress: (percent: number) => void; signal: AbortSignal }) => Promise<void>;
  /**
   * Có thì tệp (kèm chữ đang soạn) được giao cho hàng gửi chạy nền và ô soạn trống ngay, không dùng `onAttach`.
   * Nhận xong thì trả về; ném lỗi thì giữ nguyên ô soạn. Nơi nhận giữ và thu hồi ảnh xem trước của các tệp
   */
  onQueue?: (files: Staged[], text: string, rich: ChatRich, preview: Promise<ChatLinkPreview | undefined>) => Promise<void>;
  /** Có thì hiện nút micro ghi âm. Ném lỗi thì giữ bản ghi để gửi lại */
  onSendVoice?: (voice: VoiceResult) => Promise<void>;
  /** Đang trả lời một tin: hiện dải trích dẫn phía trên ô nhập */
  replyTo?: ChatReplyRef | null;
  onCancelReply?: () => void;
  /** Có thì gõ `@` hiện danh sách thành viên để tag (chỉ nhóm) */
  mentionables?: Mentionable[];
  /** Gõ `@` gợi ý thêm mục gọi trợ lý APEX (phòng khách không truyền) */
  apex?: boolean;
  /** Có thì gõ `/duan` để tìm và đính kèm dự án */
  searchProjects?: (query: string) => Promise<ChatProjectRef[]>;
  /** Có thì gõ /nghiphep, /khieunai, /chamcong, /tailieu để đính kèm bản ghi */
  searchItems?: { kinds: ChatItemKind[]; search: (kind: ChatItemKind, query: string) => Promise<ChatItemRef[]> };
  /** Báo lỗi ngoài luồng gửi (ví dụ micro bị chặn) */
  onNotice?: (message: string) => void;
  /** Có thì gõ link hiện thẻ xem trước và gửi kèm */
  loadPreview?: LoadLinkPreview;
  /** Gọi mỗi lần gõ chữ (nơi gọi tự giãn nhịp) để báo "đang soạn" */
  onTyping?: () => void;
  /** Trần mỗi tệp (khách thấp hơn nhân viên); bỏ trống thì dùng trần chung */
  maxFileBytes?: number;
  /** Có tệp app khác chia sẻ vào cuộc này: lấy một lần (lần sau trả null) rồi đưa vào hàng chờ như nút "Ảnh" */
  takeShared?: () => File[] | null;
}

const TOOL_BTN =
  'inline-flex size-11 flex-none items-center justify-center rounded-full text-primary transition active:bg-primary/10 disabled:text-slate-400 md:size-10 md:hover:bg-primary/10';
const FADE = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.2 } };
const BAR_BTN =
  'inline-flex size-11 flex-none items-center justify-center rounded-control text-slate-600 transition active:bg-primary/10 disabled:text-slate-300 md:size-9 md:hover:bg-slate-100 md:hover:text-primary md:disabled:hover:bg-transparent';

export function Composer({ disabled, disabledReason, error, onSend, onAttach, onQueue, onSendVoice, editing, replyTo, onCancelReply, mentionables, apex, searchProjects, searchItems, onNotice, onTyping, loadPreview, maxFileBytes, takeShared }: Props) {
  const [text, setText] = useState(editing?.initialText ?? '');
  const [caret, setCaret] = useState(0);
  const [sending, setSending] = useState(false);
  const [mentions, setMentions] = useState<ChatMention[]>(editing?.mentions ?? []);
  const [project, setProject] = useState<ChatProjectRef | null>(null);
  const [item, setItem] = useState<ChatItemRef | null>(null);
  // Điện thoại: bảng tính năng mở từ nút ba chấm (giống Zalo), nằm dưới ô nhập thay chỗ bàn phím
  const [panelOpen, setPanelOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  // Đang ở ô nhập (bàn phím điện thoại đang mở). Không dùng `:focus` của CSS: rời cửa sổ là mất dù con trỏ vẫn ở ô
  const [typing, setTyping] = useState(false);
  // Sticker chưa có: bấm thì báo giữa màn hình rồi tự tắt
  const [comingSoon, setComingSoon] = useState(false);
  useEffect(() => {
    if (!comingSoon) return;
    const timer = setTimeout(() => setComingSoon(false), 1800);
    return () => clearTimeout(timer);
  }, [comingSoon]);
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [editingImage, setEditingImage] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const staged = useStagedFiles(maxFileBytes);
  // Ảnh/video chọn từ bảng chọn của app vào thẳng hàng chờ (dải xem trước phía trên ô nhập)
  const picks = usePickedMedia({ items: staged.items, addPending: staged.addPending, remove: staged.remove });
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const listId = useId();
  const link = useLinkPreview(text, editing ? undefined : loadPreview);
  const imageBeingEdited = staged.items.find((s) => s.id === editingImage);
  const sendVoiceRef = useRef<() => void>(() => undefined);
  const voice = useVoiceRecorder((message) => onNotice?.(message), () => sendVoiceRef.current());

  const suggest = useSuggest({ text, caret, mentionables, apex: apex && !editing, searchProjects: editing ? undefined : searchProjects, items: editing ? undefined : searchItems });
  const popup = suggest && dismissed !== `${suggest.kind}:${text}:${caret}` ? suggest : null;
  const activeIndex = popup ? Math.min(active, Math.max(0, popup.items.length - 1)) : 0;

  // Nút Ảnh nén trước khi gửi; nút Tệp giữ nguyên bản gốc
  const pick = (input: HTMLInputElement, compress: boolean) => {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length) staged.add(files, { compress });
  };

  const grow = () => {
    const el = inputRef.current;
    if (!el) return;
    const top = el.scrollTop;
    el.style.height = 'auto';
    // Tối đa 5 dòng (max-height trong CSS), quá thì cuộn trong ô; giữ chỗ cuộn và bám theo dòng đang gõ
    el.style.height = `${Math.min(el.scrollHeight, parseFloat(getComputedStyle(el).maxHeight) || Infinity)}px`;
    el.scrollTop = el.selectionStart >= el.value.length ? el.scrollHeight : top;
  };

  // Ô không đọc được từ máy thì không gửi được, chỉ bỏ được
  const sendable = staged.items.filter((s) => s.state !== 'error' || s.file);
  const hasContent = !!text.trim() || (!editing && (sendable.length > 0 || !!project || !!item));

  // Vào chế độ sửa (Composer được tạo lại theo `key`) hoặc bắt đầu trả lời thì đưa con trỏ vào ô nhập
  useEffect(() => {
    if (!editing && !replyTo) return;
    inputRef.current?.focus();
    grow();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ khi đổi tin sửa / tin trả lời
  }, [replyTo?.id]);

  const moveCaret = (position: number) => {
    requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.setSelectionRange(position, position);
      setCaret(position);
      grow();
    });
  };

  const applySuggestion = (picked: SuggestItem) => {
    if (!popup) return;
    if (popup.kind === 'mention' && (picked.mention || picked.apex)) {
      const insert = `@${picked.mention?.name ?? picked.label} `;
      setText(text.slice(0, popup.from) + insert + text.slice(popup.to));
      if (picked.mention) setMentions((list) => (list.some((m) => m.id === picked.mention!.id) ? list : [...list, picked.mention!]));
      moveCaret(popup.from + insert.length);
    } else if (popup.kind === 'command') {
      const insert = `/${picked.id} `;
      setText(insert + text.slice(popup.to));
      moveCaret(insert.length);
    } else if (picked.project || picked.item) {
      // Mỗi tin chỉ đính kèm một thứ: chọn cái mới thì bỏ cái cũ
      setProject(picked.project ?? null);
      setItem(picked.item ?? null);
      setText(text.slice(popup.to));
      moveCaret(0);
    }
    setActive(0);
  };

  const send = async () => {
    const value = text.trim();
    if (!hasContent || sending || disabled) return;
    tapFeedback();
    // Ô nhập đang có con trỏ (bàn phím đang mở) thì giữ nguyên như vậy suốt lúc gửi; không thì không tự mở bàn phím sau khi gửi
    const keepFocus = document.activeElement === inputRef.current;
    setSending(true);
    if (editing) {
      try {
        await editing.onSave(value, mentions);
        editing.onCancel();
      } catch {
        // lỗi hiện ở dòng `error` do nơi gọi đặt; giữ nội dung để thử lại
      } finally {
        setSending(false);
      }
      return;
    }
    const rich: ChatRich = { mentions, ...(project ? { project } : {}), ...(item ? { item } : {}) };
    const clearDraft = () => {
      setText('');
      setMentions([]);
      setProject(null);
      setItem(null);
      link.reset();
      if (inputRef.current) inputRef.current.style.height = 'auto';
    };
    if (onQueue && sendable.length > 0) {
      try {
        await onQueue(sendable, value, rich, link.resolve());
        staged.take(sendable.map((s) => s.id));
        clearDraft();
      } catch {
        // nơi gọi chưa nhận (ví dụ chờ đồng ý dùng APEX): giữ nguyên ô soạn
      } finally {
        setSending(false);
      }
      return;
    }
    controllerRef.current = new AbortController();
    const { signal } = controllerRef.current;
    try {
      // Ảnh/tệp gửi lần lượt trước, chữ gửi sau cùng; tệp nào lỗi thì dừng, giữ lại phần còn lại để thử lại
      for (const item of sendable) {
        if (!onAttach) break;
        staged.patch(item.id, { state: 'sending', percent: 0 });
        try {
          await onAttach(await item.ready, { signal, onProgress: (percent) => staged.patch(item.id, { percent }) });
        } catch {
          staged.patch(item.id, { state: 'idle', percent: 0 });
          if (!signal.aborted) staged.patch(item.id, { state: 'error' });
          return;
        }
        if (signal.aborted) {
          staged.patch(item.id, { state: 'idle', percent: 0 });
          return;
        }
        staged.remove(item.id);
      }
      if (value || project || item) {
        const preview = await link.resolve();
        await onSend(value, { ...rich, ...(preview ? { preview } : {}) });
        clearDraft();
      }
    } catch {
      // lỗi hiện ở dòng `error` do nơi gọi đặt; giữ nội dung để thử lại
    } finally {
      controllerRef.current = null;
      setSending(false);
      if (keepFocus && document.activeElement !== inputRef.current) inputRef.current?.focus();
    }
  };

  const sendVoice = async () => {
    if (!onSendVoice || sending) return;
    tapFeedback();
    const result = await voice.finish();
    if (!result) return;
    setSending(true);
    try {
      await onSendVoice(result);
    } catch {
      // lỗi hiện ở dòng `error` do nơi gọi đặt
    } finally {
      setSending(false);
    }
  };
  useEffect(() => {
    sendVoiceRef.current = () => void sendVoice();
  });

  const openImagePicker = () => {
    if (!NativeMedia.isSupported()) return imageRef.current?.click();
    // Bảng chọn ảnh của app nằm chỗ bàn phím: đóng bàn phím trước
    inputRef.current?.blur();
    setPanelOpen(false);
    setPickerOpen(true);
  };

  const removeStaged = (id: number) => {
    const item = staged.items.find((s) => s.id === id);
    if (item?.state === 'sending') controllerRef.current?.abort();
    else staged.remove(id);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (popup && popup.items.length > 0 && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((activeIndex + step + popup.items.length) % popup.items.length);
    } else if (popup && popup.items.length > 0 && (e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey) {
      e.preventDefault();
      applySuggestion(popup.items[activeIndex]);
    } else if (e.key === 'Escape') {
      if (popup) setDismissed(`${popup.kind}:${text}:${caret}`);
      else if (editing) editing.onCancel();
      else if (replyTo) onCancelReply?.();
    } else if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  };

  const canVoice = !!onSendVoice && !editing && voiceSupported();
  const showMic = canVoice && !hasContent;
  const canAttach = (!!onAttach || !!onQueue) && !editing;
  // Đang sửa tin thì chờ sửa xong. Hoãn một nhịp: effect chạy hai lần lúc gắn (StrictMode) sẽ dọn mất hàng chờ vừa thêm
  useEffect(() => {
    if (!takeShared || !canAttach) return;
    queueMicrotask(() => {
      const files = takeShared();
      if (files) staged.add(files, { compress: true });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `staged` là đối tượng mới mỗi lần vẽ; `takeShared` chỉ trả tệp một lần
  }, [takeShared, canAttach]);
  const canMention = !!mentionables?.length || (!!apex && !editing);
  const canCommand = !editing && (!!searchProjects || !!searchItems?.kinds.length);
  const hasToolbar = canAttach || canMention || canCommand || canVoice;

  // Nút trên hàng công cụ chỉ gõ hộ ký hiệu; danh sách gợi ý hiện ra như khi tự gõ
  const typeAt = (position: number, insert: string) => {
    setText(text.slice(0, position) + insert + text.slice(position));
    setDismissed(null);
    setActive(0);
    moveCaret(position + insert.length);
  };
  const startMention = () => {
    inputRef.current?.focus();
    const at = inputRef.current?.selectionStart ?? text.length;
    typeAt(at, at > 0 && !/\s/.test(text[at - 1]) ? ' @' : '@');
  };
  // Lệnh chỉ nhận ở đầu tin: chèn vào đầu, chữ đang soạn được giữ phía sau
  const startCommand = () => {
    inputRef.current?.focus();
    if (text.startsWith('/')) moveCaret(1);
    else typeAt(0, '/');
  };

  const panelItems = [
    ...(canAttach ? [{ key: 'file' as const, label: 'Tệp', Icon: Paperclip }] : []),
    ...(canMention ? [{ key: 'mention' as const, label: 'Nhắc đến', Icon: AtSign }] : []),
    ...(canCommand ? [{ key: 'command' as const, label: 'Dự án, đơn', Icon: SquareSlash }] : []),
  ];
  const runPanelItem = (key: (typeof panelItems)[number]['key']) => {
    setPanelOpen(false);
    if (key === 'file') fileRef.current?.click();
    else if (key === 'mention') startMention();
    else startCommand();
  };

  // Chạm ra ngoài khung soạn thì đóng bảng
  useEffect(() => {
    if (!panelOpen) return;
    const close = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setPanelOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [panelOpen]);

  return (
    // Điện thoại chừa đáy rộng hơn để ô nhập không sát mép dưới / thanh home; đang gõ (bàn phím mở) hoặc đang mở bảng tính năng thì bỏ
    <div ref={rootRef} className={cn('relative flex-none bg-white px-3 transition-[padding] duration-200 pb-[max(1.75rem,env(safe-area-inset-bottom))] md:rounded-b-block md:pb-[max(0.5rem,env(safe-area-inset-bottom))]', (!hasToolbar || voice.recording) && 'pt-2', (typing || panelOpen) && !voice.recording && 'max-md:pb-0')}>
      {editing ? (
        <ContextBar label="Đang sửa tin nhắn" onClose={editing.onCancel} closeLabel="Hủy sửa" />
      ) : (
        <AnimatePresence initial={false} mode="wait">
          {replyTo && onCancelReply && <ContextBar key={replyTo.id} {...replyBarProps(replyTo)} onClose={onCancelReply} closeLabel="Hủy trả lời" />}
        </AnimatePresence>
      )}
      {/* Từ 768px (giống Zalo): hàng công cụ ở trên, ô nhập riêng ở dưới. Điện thoại cất tính năng vào nút ba chấm */}
      {hasToolbar && !voice.recording && (
        <div
          role="toolbar"
          aria-label="Công cụ soạn tin"
          // Bấm nút không cướp con trỏ khỏi ô nhập, để chèn đúng chỗ đang gõ
          onMouseDown={(e) => e.preventDefault()}
          className="-mx-3 mb-1 hidden items-center gap-1 border-y border-slate-200 px-2 py-0.5 md:flex"
        >
          {canAttach && (
            <>
              <button type="button" onClick={openImagePicker} disabled={disabled || sending} aria-label="Chọn ảnh hoặc video" title="Chọn ảnh hoặc video (tối đa 200MB)" className={BAR_BTN}>
                <ImagePlus size={20} />
              </button>
              <button type="button" onClick={() => fileRef.current?.click()} disabled={disabled || sending} aria-label="Chọn tệp" title="Chọn tệp (tối đa 200MB)" className={BAR_BTN}>
                <Paperclip size={20} />
              </button>
            </>
          )}
          {canMention && (
            <button type="button" onClick={startMention} disabled={disabled} aria-label="Nhắc đến" title="Nhắc đến (@)" className={BAR_BTN}>
              <AtSign size={20} />
            </button>
          )}
          {canCommand && (
            <button type="button" onClick={startCommand} disabled={disabled} aria-label="Đính kèm dự án hoặc đơn" title="Đính kèm dự án, đơn, tài liệu (/)" className={BAR_BTN}>
              <SquareSlash size={20} />
            </button>
          )}
          {canVoice && (
            <button type="button" onClick={() => void voice.start()} disabled={disabled || sending || hasContent} aria-label="Ghi âm tin nhắn thoại" title={hasContent ? 'Gửi hoặc xóa nội dung đang soạn để ghi âm' : 'Ghi âm'} className={BAR_BTN}>
              <Mic size={20} />
            </button>
          )}
        </div>
      )}
      {popup && <SuggestPopup suggest={popup} active={activeIndex} listId={listId} onPick={applySuggestion} onHover={setActive} />}
      {error && (
        <p role="alert" className="pb-1 text-sm text-red-600">
          {error}
        </p>
      )}
      {/* Kéo thả tệp: cùng hàng chờ với dán ảnh, ảnh được nén như nút Ảnh */}
      <FileDropZone enabled={canAttach && !disabled && !sending} onFiles={(files) => staged.add(files, { compress: true })} />
      {staged.error && (
        <p role="alert" className="pb-1 text-sm text-red-600">
          {staged.error}
        </p>
      )}
      {disabled && disabledReason && <p className="pb-1 text-sm text-slate-600">{disabledReason}</p>}
      {!editing && (
        <>
          {project && <ProjectChip project={project} onRemove={() => setProject(null)} />}
          {item && <ItemChip item={item} onRemove={() => setItem(null)} />}
          {link.url && <LinkPreviewBar url={link.url} preview={link.preview} onRemove={link.dismiss} />}
          <StagedStrip items={staged.items} onRemove={removeStaged} onEdit={setEditingImage} />
        </>
      )}
      {voice.recording ? (
        <RecordingBar seconds={voice.seconds} sending={sending} onCancel={voice.cancel} onSend={() => void sendVoice()} />
      ) : (
        <div className={cn('relative flex items-end gap-1', hasToolbar && 'max-md:-mx-3 max-md:border-t max-md:border-slate-200 max-md:px-2 max-md:py-1')}>
          {canAttach && (
            <>
              <input ref={imageRef} type="file" accept="image/*,video/*" multiple hidden tabIndex={-1} onChange={(e) => pick(e.target, true)} />
              <input ref={fileRef} type="file" multiple hidden tabIndex={-1} onChange={(e) => pick(e.target, false)} />
            </>
          )}
          {hasToolbar && !editing && (
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setComingSoon(true)} aria-label="Sticker" className={cn(TOOL_BTN, 'md:hidden')}>
              <Sticker size={24} />
            </button>
          )}
          <textarea
            ref={inputRef}
            value={text}
            rows={1}
            maxLength={MAX_CHARS}
            disabled={disabled}
            aria-label="Nhập tin nhắn"
            aria-controls={popup ? listId : undefined}
            aria-activedescendant={popup && popup.items.length > 0 ? `${listId}-${activeIndex}` : undefined}
            placeholder={staged.items.length > 0 ? 'Thêm chú thích hoặc gửi' : replyTo ? 'Trả lời…' : 'Nhập tin nhắn…'}
            // Gõ chữ thì bàn phím mở: đóng bảng chọn (ảnh đã chọn vẫn nằm trong dải xem trước)
            onFocus={() => {
              setPickerOpen(false);
              setPanelOpen(false);
              setTyping(true);
            }}
            onBlur={(e) => setTyping(document.activeElement === e.currentTarget)}
            onChange={(e) => {
              setText(e.target.value);
              if (e.target.value !== '' && !editing) onTyping?.();
              setCaret(e.target.selectionStart);
              setActive(0);
              if (staged.error) staged.clearError();
              grow();
            }}
            onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
            // Dán ảnh chụp màn hình / ảnh đã chép: vào dải xem trước như nút Ảnh, bấm Gửi mới gửi
            onPaste={(e) => {
              const images = canAttach && !disabled ? pastedImages(e.clipboardData) : [];
              if (!images.length) return;
              e.preventDefault();
              staged.add(images, { compress: true });
            }}
            onKeyDown={onKeyDown}
            className={cn(
              "max-h-[8.75rem] min-h-11 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-w-0 flex-1 resize-none rounded-[22px] border border-slate-300 bg-slate-100 px-4 py-2.5 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:ring-1 focus:ring-primary/30 disabled:opacity-60 md:max-h-[7.25rem] md:min-h-10 md:text-sm",
              // Có đường kẻ ngăn phía trên thì ô nhập liền nền, không cần viền riêng
              hasToolbar && 'rounded-none border-0 bg-transparent px-1 focus:ring-0 md:py-2.5',
            )}
          />
          {/* Điện thoại: các nút mờ dần khi ẩn/hiện. `popLayout` nhả chỗ ngay để ô nhập không giật lúc đang mờ */}
          <AnimatePresence initial={false} mode="popLayout">
            {panelItems.length > 0 && !text && (
              <motion.button
                key="more"
                {...FADE}
                type="button"
                onClick={() => {
                  inputRef.current?.blur();
                  setPickerOpen(false);
                  setPanelOpen((open) => !open);
                }}
                aria-label="Thêm tính năng"
                aria-expanded={panelOpen}
                className={cn(TOOL_BTN, 'transition-colors active:bg-transparent md:hidden', panelOpen && 'text-blue-600')}
              >
                <Ellipsis size={24} />
              </motion.button>
            )}
            {canAttach && !text && (
              <motion.button
                key="image"
                {...FADE} type="button" onClick={openImagePicker} disabled={disabled || sending} aria-label="Chọn ảnh hoặc video" className={cn(TOOL_BTN, 'transition-colors md:hidden')}>
                <ImagePlus size={22} />
              </motion.button>
            )}
            {showMic && (
              <motion.button
                key="mic"
                {...FADE} type="button" onClick={() => void voice.start()} disabled={disabled || sending} aria-label="Ghi âm tin nhắn thoại" className={cn(TOOL_BTN, 'transition-colors md:hidden')}>
                <Mic size={22} />
              </motion.button>
            )}
          </AnimatePresence>
          {/* Máy tính: ghi âm nằm trên hàng công cụ nên chỗ này luôn là nút gửi */}
          <button
            type="button"
            // Bấm nút không được cướp con trỏ khỏi ô nhập, nếu không điện thoại tắt bàn phím rồi bật lại khi gửi xong
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => void send()}
            disabled={disabled || sending || !hasContent}
            aria-label={editing ? 'Lưu' : 'Gửi'}
            className={cn(TOOL_BTN, 'duration-200 max-md:starting:opacity-0', sending && 'animate-pulse', showMic && 'max-md:hidden')}
          >
            <SendHorizontal size={22} />
          </button>
        </div>
      )}
      {panelOpen && !voice.recording && panelItems.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.14, ease: 'easeOut' }} className="-mx-3 grid grid-cols-4 gap-y-3 border-t border-slate-200 px-2 py-3 md:hidden">
          {panelItems.map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              disabled={disabled || sending}
              onClick={() => runPanelItem(key)}
              className="flex flex-col items-center gap-1.5 rounded-control py-1 text-xs text-slate-700 active:bg-slate-100 disabled:opacity-40"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon size={22} />
              </span>
              {label}
            </button>
          ))}
        </motion.div>
      )}
      {comingSoon &&
        createPortal(
          <div className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center p-6">
            <p role="status" className="rounded-block bg-black/85 px-5 py-3 text-center text-sm text-white">
              Tính năng đang được phát triển
            </p>
          </div>,
          document.body,
        )}
      {pickerOpen && !editing && (
        <MediaPickerPanel
          selected={picks.selected}
          count={sendable.length}
          sending={sending}
          onToggle={picks.toggle}
          onSend={() => {
            setPickerOpen(false);
            void send();
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}
      {imageBeingEdited?.file && (
        <ImageEditor
          key={imageBeingEdited.id}
          file={imageBeingEdited.file}
          onCancel={() => setEditingImage(null)}
          onDone={(edited) => {
            staged.replace(imageBeingEdited.id, edited);
            setEditingImage(null);
          }}
        />
      )}
    </div>
  );
}
