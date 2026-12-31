import dayjs from 'dayjs';
import { z } from 'zod';
import type { DocumentItem } from '@/types';
import type { RuleFormValues } from '../_hooks/use-rule-save';

export const ruleSchema = z.object({
  title: z.string().trim().min(1, { message: 'Tiêu đề không được để trống' }).max(255, { message: 'Tối đa 255 ký tự' }),
  documentType: z.string().min(1, { message: 'Vui lòng chọn loại cơ chế' }),
  summary: z.string().optional(),
  shareScope: z.enum(['all', 'department', 'user']),
  recipientDepartmentIds: z.array(z.union([z.string(), z.number()])).optional(),
  recipientUserIds: z.array(z.union([z.string(), z.number()])).optional(),
  expirationDate: z.string().optional(),
  approverId: z.string().optional(),
  requiresAcknowledgement: z.boolean(),
  supersedesId: z.number().nullable().optional(),
});

export const buildDefaults = (doc: DocumentItem | null, supersedingDoc?: DocumentItem | null): RuleFormValues => {
  const source = doc || supersedingDoc;
  if (!source) {
    return {
      title: '',
      documentType: 'regulation',
      summary: '',
      shareScope: 'all',
      recipientDepartmentIds: [],
      recipientUserIds: [],
      expirationDate: '',
      approverId: '',
      requiresAcknowledgement: false,
      supersedesId: null,
    };
  }
  const shareScope = source.shareScope === 'department' || source.shareScope === 'user' ? source.shareScope : 'all';
  return {
    title: doc ? (doc.title ?? '') : /^thay thế/i.test(source.title) ? source.title : `Thay thế ${source.title}`,
    documentType: source.documentType === 'notice' ? 'announcement' : (source.documentType ?? 'regulation'),
    summary: doc ? (doc.summary ?? '') : `Thay thế cho ${source.code}`,
    shareScope,
    recipientDepartmentIds: source.recipientDepartmentIds ?? source.recipientDepartments?.map((d) => d.id) ?? [],
    recipientUserIds: source.recipients?.map((r) => r.userId) ?? [],
    expirationDate: doc?.expirationDate ? dayjs(doc.expirationDate).format('YYYY-MM-DD') : '',
    approverId: doc?.approverId ?? '',
    requiresAcknowledgement: source.requiresAcknowledgement ?? false,
    supersedesId: doc ? (doc.supersedesId ?? doc.supersedesDoc?.id ?? null) : source.id,
  };
};
