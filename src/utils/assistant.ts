// Hàm thuần của APEX: dựng bong bóng, áp sự kiện luồng, định dạng giá trị thẻ nháp
import { isAxiosError } from 'axios';
import { ASSISTANT_ENUM_MAPS, ASSISTANT_ERROR_MAP, ASSISTANT_FALLBACK_ERROR, ASSISTANT_NO_TEXT } from '@/config/assistant';
import { invalidateAdjustmentData } from '@/utils/attendance';
import { formatCurrency } from '@/utils/currency';
import queryClient from '@/utils/query';
import type {
  AssistantChatEntry,
  AssistantDoorBatch,
  AssistantDoorBatchEntry,
  AssistantDoorEdit,
  AssistantDoorEditEntry,
  AssistantDraft,
  AssistantDraftField,
  AssistantMessage,
  AssistantStreamEvent,
} from '@/types';

export const toChatEntry = (message: AssistantMessage): AssistantChatEntry => ({
  key: `m-${message.id}`,
  role: message.role,
  content: message.attachments.length && message.content === ASSISTANT_NO_TEXT ? '' : message.content,
  status: message.status,
  drafts: message.drafts,
  tables: [],
  tours: message.tours,
  choices: message.choices ?? [], // máy chủ cũ chưa có trường này
  doorBatches: [],
  doorEdits: (message.doorsEdited ?? []).flatMap((raw) => toDoorEdit(raw) ?? []),
  hasTable: message.hasTable,
  attachments: message.attachments,
  messageId: message.id,
  feedback: message.feedback,
});

const upsertById = <T extends { id: string }>(list: T[], next: T) =>
  list.some((item) => item.id === next.id) ? list.map((item) => (item.id === next.id ? next : item)) : [...list, next];

export function applyStreamEvent(entry: AssistantChatEntry, { event, data }: AssistantStreamEvent): AssistantChatEntry {
  switch (event) {
    case 'delta':
      return { ...entry, content: entry.content + data.text, runningTool: null };
    case 'tool':
      return { ...entry, runningTool: data.status === 'running' ? data.name : null };
    case 'draft':
      return { ...entry, drafts: upsertById(entry.drafts, data.draft) };
    case 'table':
      return { ...entry, tables: upsertById(entry.tables, data.table) };
    case 'card':
      return { ...entry, cards: upsertById(entry.cards ?? [], data.card) };
    case 'tour':
      return { ...entry, tours: upsertById(entry.tours, data.tour) };
    case 'choices':
      return { ...entry, choices: data.options };
    case 'done':
      return { ...entry, status: 'ok', finishReason: data.finishReason, runningTool: null };
    case 'error':
      return { ...entry, status: 'error', errorMessage: data.message, runningTool: null, retry: data.retryable ? entry.retry : undefined };
    default:
      return entry;
  }
}

/** Bù trường thiếu của lần sửa cửa; thiếu định danh thì bỏ qua, không làm vỡ khung chat */
export function toDoorEdit(raw: Partial<AssistantDoorEdit> | null | undefined): AssistantDoorEdit | null {
  if (!raw?.editId || typeof raw.projectId !== 'number') return null;
  return {
    editId: raw.editId,
    projectId: raw.projectId,
    projectCode: raw.projectCode ?? '',
    projectName: raw.projectName ?? '',
    canUndo: raw.canUndo === true,
    edited: (raw.edited ?? []).map((door) => ({ ...door, changes: door.changes ?? [] })),
    skipped: raw.skipped ?? [],
  };
}

/** Như `placeDoorBatch` cho sự kiện `doors_edited` */
export function placeDoorEdit(entries: AssistantChatEntry[], replyKey: string, edit: AssistantDoorEdit): AssistantChatEntry[] {
  const isSame = (item: AssistantDoorEditEntry) => item.editId === edit.editId;
  const undo = entries.flatMap((entry) => entry.doorEdits).find((item) => isSame(item) && item.undo)?.undo;
  return entries.map((entry) => {
    const others = entry.doorEdits.filter((item) => !isSame(item));
    if (entry.key === replyKey) return { ...entry, doorEdits: [...others, { ...edit, undo }] };
    return others.length === entry.doorEdits.length ? entry : { ...entry, doorEdits: others };
  });
}

/**
 * Sự kiện `doors`: đặt loạt cửa vào tin trả lời `replyKey`. Gửi lại tin thì máy chủ phát lại cùng loạt,
 * nên gỡ thẻ cũ ở mọi tin khác và giữ kết quả hoàn tác đã có.
 */
export function placeDoorBatch(entries: AssistantChatEntry[], replyKey: string, batch: AssistantDoorBatch): AssistantChatEntry[] {
  const isSame = (item: AssistantDoorBatchEntry) => item.batchId === batch.batchId;
  const undo = entries.flatMap((entry) => entry.doorBatches).find((item) => isSame(item) && item.undo)?.undo;
  return entries.map((entry) => {
    const others = entry.doorBatches.filter((item) => !isSame(item));
    if (entry.key === replyKey) return { ...entry, doorBatches: [...others, { ...batch, undo }] };
    return others.length === entry.doorBatches.length ? entry : { ...entry, doorBatches: others };
  });
}

const WORK_QUERY_KEYS = [
  'leave-requests', 'leave-requests-stats', 'staff-tasks', 'staff-tasks-summary', 'staff-tasks-report',
  'customers', 'suggestions', 'suggestions-stats', 'warehouse', 'finance', 'documents',
  'projects', 'project', 'project_overview', 'project_contracts', 'project_ledger_summary', 'project_transactions',
  'project_quotation_active', 'project_quotation_sheet', 'project_quotation_material_analysis',
  'project_warranty', 'project_positions', 'progress_matrix', 'production_orders',
  'glass-orders', 'project_quotations', 'quotation_overview', 'global_warranty_queue', 'global_warranty_badge',
];

/** Một thẻ nháp vừa được thực hiện: làm mới dữ liệu công việc đang hiện ở các màn khác */
export function invalidateAssistantWorkData() {
  WORK_QUERY_KEYS.forEach((key) => void queryClient.invalidateQueries({ queryKey: [key] }));
  invalidateAdjustmentData(); // khiếu nại và chấm công
}

/** Thay các nháp trên màn hình bằng bản mới nhất (theo id), không đụng nội dung tin */
export function mergeDrafts(entries: AssistantChatEntry[], drafts: AssistantDraft[]): AssistantChatEntry[] {
  const byId = new Map(drafts.map((d) => [d.id, d]));
  return entries.map((entry) =>
    entry.drafts.some((d) => byId.has(d.id)) ? { ...entry, drafts: entry.drafts.map((d) => byId.get(d.id) ?? d) } : entry,
  );
}

/** Thông điệp của server trước, bản đồ theo mã là dự phòng */
export function assistantErrorMessage(error: unknown, fallback = ASSISTANT_FALLBACK_ERROR): string {
  let code = '';
  let message = '';
  if (isAxiosError<{ details?: { code?: string; message?: string } }>(error)) {
    code = error.response?.data?.details?.code ?? '';
    message = error.response?.data?.details?.message ?? '';
  } else if (error && typeof error === 'object' && 'code' in error && 'status' in error) {
    // AssistantRequestError của luồng SSE
    code = String(error.code);
    message = 'message' in error ? String(error.message) : '';
  }
  return message || ASSISTANT_ERROR_MAP[code] || fallback;
}

const LOCAL_ORIGIN = 'https://app.invalid';

/** Chỉ nhận đường dẫn nội bộ dưới /app/ (chặn `//host`, `..`, giao thức lạ); còn lại trả chuỗi rỗng */
export function safeAppPath(url: string): string {
  if (!url.startsWith('/app/')) return '';
  const parsed = new URL(url, LOCAL_ORIGIN);
  return parsed.origin === LOCAL_ORIGIN && parsed.pathname.startsWith('/app/') ? url : '';
}

const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const pad = (n: number) => String(n).padStart(2, '0');
const dayText = (date: Date) => `${WEEKDAYS[date.getDay()]}, ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;

export function formatDraftValue(field: AssistantDraftField): string {
  if (field.values?.length) return field.values.join(', ');
  const value = field.value;
  if (!value) return '–';
  switch (field.kind) {
    case 'date': {
      // Dựng theo giờ máy từ YYYY-MM-DD để không lệch ngày
      const [year, month, day] = value.split('-').map(Number);
      return year && month && day ? dayText(new Date(year, month - 1, day)) : value;
    }
    case 'datetime': {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? value : `${pad(date.getHours())}:${pad(date.getMinutes())} ${dayText(date)}`;
    }
    case 'money':
      return formatCurrency(value);
    case 'percent':
      return `${Number(value).toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`;
    case 'enum':
      return (field.enumDomain && ASSISTANT_ENUM_MAPS[field.enumDomain]?.[value]) || value;
    default:
      return value;
  }
}

/** Trường của một dòng định khoản; `previous` chỉ có khi thẻ sửa phiếu đổi trường đó (giá trị cũ) */
export interface DraftLineField {
  suffix: string;
  field: AssistantDraftField;
  previous?: AssistantDraftField;
}

/**
 * Một khối trên thẻ: trường lẻ, nhóm các trường của dòng định khoản thứ `number` (thẻ phiếu tài chính),
 * hoặc trường đã đổi của thẻ sửa phiếu (`field` mới, `previous` cũ).
 * `change` của dòng chỉ có ở thẻ sửa phiếu: dòng mới thêm, dòng bị xóa, hoặc dòng có trường đổi (trường đổi mang `previous`).
 */
export type DraftFieldBlock =
  | { type: 'field'; field: AssistantDraftField }
  | { type: 'change'; field: AssistantDraftField; previous: AssistantDraftField }
  | { type: 'line'; number: number; fields: DraftLineField[]; change?: 'added' | 'removed' | 'edited' };

const LINE_SUFFIXES = 'Kind|Description|DebitAccount|CreditAccount|Amount|CostItem';
const LINE_KEY = new RegExp(`^line(\\d+)(${LINE_SUFFIXES})$`);
const PREVIOUS_LINE_KEY = new RegExp(`^previousLine(\\d+)(${LINE_SUFFIXES})$`);
/** Khóa giá trị cũ của thẻ sửa phiếu: `previous` + khóa mới viết hoa chữ đầu (`project` → `previousProject`) */
const PREVIOUS_KEY = /^previous([A-Z]\w*)$/;
export const NEEDS_CHECK_KEY = 'needsCheck';
export const CHANGED_FIELDS_KEY = 'changedFields';
const LINE_KINDS: AssistantDraft['kind'][] = ['voucher.create', 'voucher.update', 'voucher.post', 'voucher.unpost'];
const UPDATE_KIND: AssistantDraft['kind'] = 'voucher.update';

export const isEmptyField = (field: AssistantDraftField) => !field.value && !field.values?.length;
const emptyLike = (field: AssistantDraftField): AssistantDraftField => ({ ...field, value: null, values: null });
const sameValue = (a: AssistantDraftField, b: AssistantDraftField) => a.value === b.value && (a.values ?? []).join('\n') === (b.values ?? []).join('\n');
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** Ghép dòng mới với dòng cũ cùng số thứ tự (chỉ thẻ sửa phiếu có dòng cũ) */
function lineBlocks(kind: AssistantDraft['kind'], now: Map<number, DraftLineField[]>, before: Map<number, DraftLineField[]>): DraftFieldBlock[] {
  const numbers = [...new Set([...now.keys(), ...before.keys()])].sort((a, b) => a - b);
  return numbers.map((number): DraftFieldBlock => {
    const fields = now.get(number) ?? [];
    const old = before.get(number);
    if (kind !== UPDATE_KIND) return { type: 'line', number, fields };
    if (!old) return { type: 'line', number, fields, change: 'added' };
    if (!fields.length) return { type: 'line', number, fields: old, change: 'removed' };
    const oldBySuffix = new Map(old.map((item) => [item.suffix, item.field]));
    const merged: DraftLineField[] = fields.map(({ suffix, field }) => {
      const prev = oldBySuffix.get(suffix);
      oldBySuffix.delete(suffix);
      if (!prev) return { suffix, field, previous: emptyLike(field) };
      return sameValue(prev, field) ? { suffix, field } : { suffix, field, previous: prev };
    });
    // Trường có ở dòng cũ mà dòng mới bỏ (vd. hạng mục chi phí): hiện "Đã xóa"
    oldBySuffix.forEach((prev, suffix) => merged.push({ suffix, field: emptyLike(prev), previous: prev }));
    return { type: 'line', number, fields: merged, change: merged.some((item) => item.previous) ? 'edited' : undefined };
  });
}

/**
 * Gom trường của thẻ để hiển thị. Thẻ phiếu tài chính (`voucher.create | update | post | unpost`) gom `line{N}…` thành nhóm theo từng dòng.
 * Thẻ `voucher.update`: trường có `previous{Khóa}` thành khối `change` (cũ → mới), dòng cũ `previousLine{N}…` ghép vào đúng dòng mới.
 * `needsCheck` (khóa cần kiểm) và `changedFields` (khóa đã đổi) không phải một dòng hiển thị: trả về dưới dạng tập khóa để tô nổi bật.
 */
export function groupDraftFields(
  kind: AssistantDraft['kind'],
  fields: AssistantDraftField[],
): { blocks: DraftFieldBlock[]; needsCheck: Set<string>; changed: Set<string> } {
  const needsCheck = new Set(fields.find((f) => f.key === NEEDS_CHECK_KEY)?.values ?? []);
  const changed = new Set(fields.find((f) => f.key === CHANGED_FIELDS_KEY)?.values ?? []);
  const withLines = LINE_KINDS.includes(kind);
  const isUpdate = kind === UPDATE_KIND;

  type Draft = DraftFieldBlock | { type: 'lines' };
  const items: Draft[] = [];
  const now = new Map<number, DraftLineField[]>();
  const before = new Map<number, DraftLineField[]>();
  const previous = new Map<string, AssistantDraftField>();
  let anchored = false;
  const addLine = (target: Map<number, DraftLineField[]>, number: number, item: DraftLineField) => {
    if (!anchored) {
      anchored = true;
      items.push({ type: 'lines' }); // các dòng định khoản đứng ở vị trí dòng đầu tiên gặp
    }
    target.set(number, [...(target.get(number) ?? []), item]);
  };

  for (const field of fields) {
    if (field.key === NEEDS_CHECK_KEY || field.key === CHANGED_FIELDS_KEY) continue;
    const oldLine = withLines && isUpdate ? PREVIOUS_LINE_KEY.exec(field.key) : null;
    if (oldLine) {
      addLine(before, Number(oldLine[1]), { suffix: oldLine[2], field });
      continue;
    }
    const newLine = withLines ? LINE_KEY.exec(field.key) : null;
    if (newLine) {
      addLine(now, Number(newLine[1]), { suffix: newLine[2], field });
      continue;
    }
    const old = isUpdate ? PREVIOUS_KEY.exec(field.key) : null;
    if (old) {
      previous.set(lowerFirst(old[1]), field);
      continue;
    }
    items.push({ type: 'field', field });
  }

  const blocks = items.flatMap((item): DraftFieldBlock[] => {
    if (item.type === 'lines') return lineBlocks(kind, now, before);
    if (item.type === 'field') {
      const old = previous.get(item.field.key);
      if (!old) return [item];
      previous.delete(item.field.key);
      return [{ type: 'change', field: item.field, previous: old }];
    }
    return [item];
  });
  // Có giá trị cũ mà không có trường mới (trường bị xóa hẳn): vẫn hiện là "Đã xóa", không để lộ khóa trần
  previous.forEach((old, key) => blocks.push({ type: 'change', field: emptyLike({ ...old, key }), previous: old }));
  return { blocks, needsCheck, changed };
}

export const formatCountdown = (seconds: number) => `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
