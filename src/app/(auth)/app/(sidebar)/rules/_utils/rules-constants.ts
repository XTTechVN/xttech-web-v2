import type { RulesScope } from '@/types';
import { DOCUMENT_STATUS_MAP } from '@/types';
import { RULES_QUERY_KEYS } from '@/utils';

export { RULES_QUERY_KEYS };

export type RulesTab = 'current' | 'drafts' | 'to_process';

export const RULES_PAGE_SIZE = 20;
export const EXPIRING_SOON_DAYS = 30;

export const CURRENT_STATUS_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  ...(['published', 'superseded', 'expired'] as const).map((key) => ({
    value: key,
    label: DOCUMENT_STATUS_MAP[key].label,
  })),
];

export const SCOPE_OPTIONS = [
  { value: 'all', label: 'Toàn công ty' },
  { value: 'department', label: 'Theo phòng ban' },
  { value: 'user', label: 'Theo cá nhân' },
];

export const expandDocumentTypes = (type: string): string | undefined => {
  if (!type) return undefined;
  return type === 'announcement' ? 'announcement,notice' : type;
};

export const SCOPE_BY_TAB: Record<Exclude<RulesTab, 'current'>, RulesScope> = {
  drafts: 'drafts',
  to_process: 'to_process',
};
