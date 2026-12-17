'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronRight, ImagePlus, Mic, Paperclip, SendHorizontal } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/utils/cn';
import { NativeMedia } from '@/utils/native-media';
import type { ChatItemKind, ChatItemRef, ChatMention, ChatProjectRef, ChatReplyRef, ChatRich } from '@/types';
import { ContextBar, ItemChip, ProjectChip, replyBarProps } from './composer-bars';
import { MediaPickerPanel, usePickedMedia } from './media-picker';
import { StagedStrip, useStagedFiles } from './composer-staged';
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
  /** Gọi mỗi lần gõ chữ (nơi gọi tự giãn nhịp) để báo "đang soạn" */
  onTyping?: () => void;
}

// Chuyển động thu gọn nút công cụ: tween êm, không lò xo nên không nảy
const TOOLS_HIDDEN = { width: 0, opacity: 0 };
const TOOLS_SHOWN = { width: 'auto', opacity: 1 };
const TOOLS_MOTION = { duration: 0.22, ease: [0.4, 0, 0.2, 1] as const };
const TOOL_BTN =
  'inline-flex size-11 flex-none items-center justify-center rounded-full text-primary transition active:bg-primary/10 disabled:text-slate-400 md:size-10 md:hover:bg-primary/10';

export function Composer({ disabled, disabledReason, error, onSend, onAttach, onSendVoice, editing, replyTo, onCancelReply, mentionables, apex, searchProjects, searchItems, onNotice, onTyping }: Props) {
  const [text, setText] = useState(editing?.initialText ?? '');
  const [caret, setCaret] = useState(0);
  const [sending, setSending] = useState(false);
  const [mentions, setMentions] = useState<ChatMention[]>(editing?.mentions ?? []);
  const [project, setProject] = useState<ChatProjectRef | null>(null);
  const [item, setItem] = useState<ChatItemRef | null>(null);
  // Đang gõ thì nút ảnh/tệp gọn thành một mũi tên; bấm để mở lại
  const [toolsOpen, setToolsOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [editingImage, setEditingImage] = useState<number | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const staged = useStagedFiles();
  // Ảnh/video chọn từ bảng chọn của app vào thẳng hàng chờ (dải xem trước phía trên ô nhập)
  const picks = usePickedMedia({ items: staged.items, add: staged.add, remove: staged.remove, onError: (message) => onNotice?.(message) });
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const imageRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const listId = useId();
  const imageBeingEdited = staged.items.find((s) => s.id === editingImage);
  const sendVoiceRef = useRef<() => void>(() => undefined);
  const voice = useVoiceRecorder((message) => onNotice?.(message), () => sendVoiceRef.current());

  const suggest = useSuggest({ text, caret, mentionables, apex: apex && !editing, searchProjects: editing ? undefined : searchProjects, items: editing ? undefined : searchItems });
  const popup = suggest && dismissed !== `${suggest.kind}:${text}:${caret}` ? suggest : null;
  const activeIndex = popup ? Math.min(active, Math.max(0, popup.items.length - 1)) : 0;

  const pick = (input: HTMLInputElement) => {
    const files = Array.from(input.files ?? []);
    input.value = '';
    if (files.length) staged.add(files);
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

  const hasContent = !!text.trim() || (!editing && (staged.items.length > 0 || !!project || !!item));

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
    controllerRef.current = new AbortController();
    const { signal } = controllerRef.current;
    try {
      // Ảnh/tệp gửi lần lượt trước, chữ gửi sau cùng; tệp nào lỗi thì dừng, giữ lại phần còn lại để thử lại
      for (const item of staged.items) {
        if (!onAttach) break;
        staged.patch(item.id, { state: 'sending', percent: 0 });
        try {
          await onAttach(item.file, { signal, onProgress: (percent) => staged.patch(item.id, { percent }) });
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
        await onSend(value, { mentions, ...(project ? { project } : {}), ...(item ? { item } : {}) });
        setText('');
        setToolsOpen(false);
        setMentions([]);
        setProject(null);
        setItem(null);
        if (inputRef.current) inputRef.current.style.height = 'auto';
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

    const openImagePicker = () => (NativeMedia.isSupported() ? setPickerOpen(true) : imageRef.current?.click());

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

  const showMic = !!onSendVoice && !editing && voiceSupported() && !hasContent;

  return (
    <div className="relative flex-none bg-white px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 md:rounded-b-block">
      {popup && <SuggestPopup suggest={popup} active={activeIndex} listId={listId} onPick={applySuggestion} onHover={setActive} />}
      {error && (
        <p role="alert" className="pb-1 text-sm text-red-600">
          {error}
        </p>
      )}
      {staged.error && (
        <p role="alert" className="pb-1 text-sm text-red-600">
          {staged.error}
        </p>
      )}
      {disabled && disabledReason && <p className="pb-1 text-sm text-slate-600">{disabledReason}</p>}
      {editing ? (
        <ContextBar label="Đang sửa tin nhắn" onClose={editing.onCancel} closeLabel="Hủy sửa" />
      ) : (
        <>
          <AnimatePresence initial={false} mode="wait">
            {replyTo && onCancelReply && <ContextBar key={replyTo.id} {...replyBarProps(replyTo)} onClose={onCancelReply} closeLabel="Hủy trả lời" />}
          </AnimatePresence>
          {project && <ProjectChip project={project} onRemove={() => setProject(null)} />}
          {item && <ItemChip item={item} onRemove={() => setItem(null)} />}
          <StagedStrip items={staged.items} onRemove={removeStaged} onEdit={setEditingImage} />
        </>
      )}
      {voice.recording ? (
        <RecordingBar seconds={voice.seconds} sending={sending} onCancel={voice.cancel} onSend={() => void sendVoice()} />
      ) : (
        <div className="flex items-end gap-1">
          {onAttach && !editing && (
            <>
              <input ref={imageRef} type="file" accept="image/*,video/*" multiple hidden tabIndex={-1} onChange={(e) => pick(e.target)} />
              <input ref={fileRef} type="file" multiple hidden tabIndex={-1} onChange={(e) => pick(e.target)} />
              {/* Thu gọn / mở ra bằng độ rộng + độ mờ, không nảy; ô nhập co giãn theo */}
              <AnimatePresence initial={false}>
                {text === '' || toolsOpen ? (
                  <motion.div key="tools" className="flex flex-none overflow-hidden" initial={TOOLS_HIDDEN} animate={TOOLS_SHOWN} exit={TOOLS_HIDDEN} transition={TOOLS_MOTION}>
                    <button type="button" onClick={openImagePicker} disabled={disabled || sending} aria-label="Chọn ảnh hoặc video" title="Chọn ảnh hoặc video (tối đa 200MB)" className={TOOL_BTN}>
                      <ImagePlus size={22} />
                    </button>
                    <button type="button" onClick={() => fileRef.current?.click()} disabled={disabled || sending} aria-label="Chọn tệp" title="Chọn tệp (tối đa 200MB)" className={TOOL_BTN}>
                      <Paperclip size={22} />
                    </button>
                  </motion.div>
                ) : (
                  <motion.div key="more" className="flex flex-none overflow-hidden" initial={TOOLS_HIDDEN} animate={TOOLS_SHOWN} exit={TOOLS_HIDDEN} transition={TOOLS_MOTION}>
                    <button type="button" onClick={() => setToolsOpen(true)} aria-label="Hiện nút chọn ảnh và tệp" className={TOOL_BTN}>
                      <ChevronRight size={22} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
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
            placeholder={staged.items.length > 0 ? 'Thêm chú thích hoặc gửi' : replyTo ? 'Trả lời…' : 'Aa'}
            // Gõ chữ thì bàn phím mở: đóng bảng chọn (ảnh đã chọn vẫn nằm trong dải xem trước)
            onFocus={() => setPickerOpen(false)}
            onChange={(e) => {
              setText(e.target.value);
              if (e.target.value === '') setToolsOpen(false);
              else if (!editing) onTyping?.();
              setCaret(e.target.selectionStart);
              setActive(0);
              if (staged.error) staged.clearError();
              grow();
            }}
            onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
            onKeyDown={onKeyDown}
            className="max-h-[8.75rem] min-h-11 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-w-0 flex-1 resize-none rounded-[22px] border border-slate-300 bg-slate-100 px-4 py-2.5 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:ring-1 focus:ring-primary/30 disabled:opacity-60 md:max-h-[7.25rem] md:min-h-10 md:py-2 md:text-sm"
          />
          {showMic ? (
            <button type="button" onClick={() => void voice.start()} disabled={disabled || sending} aria-label="Ghi âm tin nhắn thoại" title="Ghi âm" className={TOOL_BTN}>
              <Mic size={22} />
            </button>
          ) : (
            <button
              type="button"
              // Bấm nút không được cướp con trỏ khỏi ô nhập, nếu không điện thoại tắt bàn phím rồi bật lại khi gửi xong
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => void send()}
              disabled={disabled || sending || !hasContent}
              aria-label={editing ? 'Lưu' : 'Gửi'}
              className={cn(TOOL_BTN, sending && 'animate-pulse')}
            >
              <SendHorizontal size={22} />
            </button>
          )}
        </div>
      )}
      {pickerOpen && !editing && (
        <MediaPickerPanel
          selected={picks.selected}
          loadingIds={picks.loading}
          count={staged.items.length}
          sending={sending}
          onToggle={picks.toggle}
          onSend={() => {
            setPickerOpen(false);
            void send();
          }}
          onClose={() => setPickerOpen(false)}
        />
      )}
      {imageBeingEdited && (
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
