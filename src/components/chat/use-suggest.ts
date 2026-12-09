import { useEffect, useState } from 'react';
import type { ChatMention, ChatProjectRef } from '@/types';
import { fold } from '@/utils/chat-rich';

export type SuggestKind = 'mention' | 'command' | 'project';

export interface SuggestItem {
  id: string;
  label: string;
  hint?: string;
  avatar?: { name: string; src?: string };
  project?: ChatProjectRef;
  mention?: ChatMention;
}

export interface Suggest {
  kind: SuggestKind;
  title: string;
  items: SuggestItem[];
  loading: boolean;
  /** Đoạn chữ sẽ bị thay khi chọn: từ ký tự `@` hoặc `/` tới con trỏ */
  from: number;
  to: number;
}

export interface Mentionable extends ChatMention {
  avatar?: string;
}

interface Options {
  text: string;
  caret: number;
  mentionables?: Mentionable[];
  /** Có thì bật lệnh /duan; trả về dự án khớp từ khóa */
  searchProjects?: (query: string) => Promise<ChatProjectRef[]>;
}

const COMMANDS: SuggestItem[] = [{ id: 'duan', label: '/duan', hint: 'Đính kèm một dự án vào tin nhắn' }];
const MAX_MENTIONS = 6;

/**
 * Gợi ý khi gõ: `@` + tên (tag thành viên), `/` (danh sách lệnh), `/duan từ-khóa` (tìm dự án để đính kèm).
 * Chỉ tính theo chữ trước con trỏ; trả null khi không có gợi ý nào.
 */
export function useSuggest({ text, caret, mentionables, searchProjects }: Options): Suggest | null {
  const before = text.slice(0, caret);
  const mention = mentionables && mentionables.length > 0 ? /(?:^|\s)@([^\s@]*)$/.exec(before) : null;
  const slash = searchProjects ? /^\/(\S*)(?:\s([^\n]*))?$/.exec(before) : null;
  const projectQuery = slash && slash[1] === 'duan' && slash[2] !== undefined ? slash[2].trim() : null;

  const [found, setFound] = useState<{ query: string; items: ChatProjectRef[] } | null>(null);

  useEffect(() => {
    if (projectQuery === null || !searchProjects) return;
    let alive = true;
    const timer = setTimeout(() => {
      searchProjects(projectQuery)
        .then((items) => alive && setFound({ query: projectQuery, items }))
        .catch(() => alive && setFound({ query: projectQuery, items: [] }));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [projectQuery, searchProjects]);

  if (projectQuery !== null) {
    const ready = found?.query === projectQuery;
    return {
      kind: 'project',
      title: 'Chọn dự án để đính kèm',
      loading: !ready,
      items: ready ? found.items.map((p) => ({ id: String(p.id), label: p.name, hint: p.code, project: p })) : [],
      from: 0,
      to: caret,
    };
  }
  if (slash && slash[2] === undefined) {
    const q = fold(slash[1]);
    const items = COMMANDS.filter((c) => fold(c.id).startsWith(q));
    return items.length > 0 ? { kind: 'command', title: 'Lệnh', loading: false, items, from: 0, to: caret } : null;
  }
  if (mention && mentionables) {
    const q = fold(mention[1]);
    const items = mentionables
      .filter((m) => fold(m.name).includes(q))
      .slice(0, MAX_MENTIONS)
      .map((m) => ({ id: m.id, label: m.name, avatar: { name: m.name, src: m.avatar }, mention: { id: m.id, name: m.name } }));
    return { kind: 'mention', title: 'Nhắc đến thành viên', loading: false, items, from: caret - mention[1].length - 1, to: caret };
  }
  return null;
}
