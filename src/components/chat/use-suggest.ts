import { useEffect, useState } from 'react';
import type { ChatItemKind, ChatItemRef, ChatMention, ChatProjectRef } from '@/types';
import { CHAT_ITEM_KINDS, CHAT_ITEM_ORDER, itemKindOfCommand } from '@/utils/chat-items';
import { APEX_SUGGEST_HINT, ASSISTANT_NAME } from '@/config/assistant';
import { fold } from '@/utils/chat-rich';
import { getFileUrl } from '@/utils/string';

export type SuggestKind = 'mention' | 'command' | 'project' | 'item';

export interface SuggestItem {
  id: string;
  label: string;
  hint?: string;
  avatar?: { name: string; src?: string };
  project?: ChatProjectRef;
  item?: ChatItemRef;
  mention?: ChatMention;
  /** Mục gọi trợ lý: chọn thì chèn `@APEX ` */
  apex?: true;
  /** Mục nhắc cả nhóm: hiện biểu tượng @ thay avatar */
  everyone?: true;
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
  /** Loại bản ghi được phép đính kèm (theo quyền) cùng hàm tìm; có thì bật /nghiphep, /khieunai, /chamcong, /tailieu */
  items?: { kinds: ChatItemKind[]; search: (kind: ChatItemKind, query: string) => Promise<ChatItemRef[]> };
  /** Có thì gõ `@` gợi ý thêm mục APEX đứng đầu (kể cả cuộc 1-1 không có danh sách tag) */
  apex?: boolean;
}

const PROJECT_COMMAND: SuggestItem = { id: 'duan', label: '/duan', hint: 'Đính kèm một dự án vào tin nhắn' };
const MAX_MENTIONS = 6;
/** Tag cả nhóm: id đặc biệt, ai cũng thấy tin nổi bật như được nhắc riêng */
export const MENTION_ALL: ChatMention = { id: 'all', name: 'Mọi người' };
const ALL_ITEM: SuggestItem = { id: 'all', label: MENTION_ALL.name, hint: 'Nhắc tất cả thành viên trong nhóm', mention: MENTION_ALL, everyone: true };
const APEX_ITEM: SuggestItem = { id: 'apex', label: ASSISTANT_NAME, hint: APEX_SUGGEST_HINT, apex: true };

/**
 * Gợi ý khi gõ: `@` + tên (tag thành viên), `/` (danh sách lệnh), `/duan từ-khóa` (tìm dự án để đính kèm).
 * Chỉ tính theo chữ trước con trỏ; trả null khi không có gợi ý nào.
 */
export function useSuggest({ text, caret, mentionables, searchProjects, items: itemSource, apex }: Options): Suggest | null {
  const before = text.slice(0, caret);
  const mention = (mentionables && mentionables.length > 0) || apex ? /(?:^|\s)@([^\s@]*)$/.exec(before) : null;
  const slash = searchProjects || itemSource ? /^\/(\S*)(?:\s([^\n]*))?$/.exec(before) : null;
  const itemKind = slash && itemSource && slash[2] !== undefined ? itemKindOfCommand(slash[1]) : undefined;
  const itemAllowed = !!itemKind && !!itemSource?.kinds.includes(itemKind);
  const projectQuery = slash && searchProjects && slash[1] === 'duan' && slash[2] !== undefined ? slash[2].trim() : null;
  const itemQuery = itemAllowed ? slash![2]!.trim() : null;
  const itemSearch = itemSource?.search;

  const [found, setFound] = useState<{ query: string; items: ChatProjectRef[] } | null>(null);
  const [foundItems, setFoundItems] = useState<{ key: string; items: ChatItemRef[] } | null>(null);
  const itemKey = itemKind && itemQuery !== null ? `${itemKind}:${itemQuery}` : null;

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

  useEffect(() => {
    if (!itemKey || !itemKind || itemQuery === null || !itemSearch) return;
    let alive = true;
    const timer = setTimeout(() => {
      itemSearch(itemKind, itemQuery)
        .then((items) => alive && setFoundItems({ key: itemKey, items }))
        .catch(() => alive && setFoundItems({ key: itemKey, items: [] }));
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [itemKey, itemKind, itemQuery, itemSearch]);

  if (itemKey && itemKind) {
    const ready = foundItems?.key === itemKey;
    return {
      kind: 'item',
      title: `Chọn ${CHAT_ITEM_KINDS[itemKind].noun} để đính kèm`,
      loading: !ready,
      items: ready ? foundItems.items.map((it) => ({ id: String(it.id), label: it.title, hint: it.kind === 'location' ? it.status : [it.person, it.detail.split('\n')[0]].filter(Boolean).join(' · '), avatar: it.kind === 'location' ? { name: it.title, src: it.avatar ? getFileUrl(it.avatar) : undefined } : undefined, item: it })) : [],
      from: 0,
      to: caret,
    };
  }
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
    const commands: SuggestItem[] = [
      ...(searchProjects ? [PROJECT_COMMAND] : []),
      ...CHAT_ITEM_ORDER.filter((k) => itemSource?.kinds.includes(k)).map((k) => ({
        id: CHAT_ITEM_KINDS[k].command,
        label: `/${CHAT_ITEM_KINDS[k].command}`,
        hint: `Đính kèm ${CHAT_ITEM_KINDS[k].noun} vào tin nhắn`,
      })),
    ];
    const items = commands.filter((c) => fold(c.id).startsWith(q));
    return items.length > 0 ? { kind: 'command', title: 'Lệnh', loading: false, items, from: 0, to: caret } : null;
  }
  if (mention) {
    const q = fold(mention[1]);
    const members = (mentionables ?? [])
      .filter((m) => fold(m.name).includes(q))
      .slice(0, MAX_MENTIONS)
      .map((m) => ({ id: m.id, label: m.name, avatar: { name: m.name, src: m.avatar }, mention: { id: m.id, name: m.name } }));
    // Gõ "all" (thói quen cũ) hay "moi" đều ra
    const withAll = mentionables?.length && ['all', MENTION_ALL.name].some((word) => fold(word).startsWith(q)) ? [ALL_ITEM, ...members] : members;
    const items = apex && fold(ASSISTANT_NAME).startsWith(q) ? [APEX_ITEM, ...withAll] : withAll;
    // Cuộc 1-1 chỉ có mục APEX: gõ tên khác thì không hiện gì
    if (!mentionables?.length && items.length === 0) return null;
    const title = mentionables?.length ? 'Nhắc đến thành viên' : 'Gọi trợ lý';
    return { kind: 'mention', title, loading: false, items, from: caret - mention[1].length - 1, to: caret };
  }
  return null;
}
