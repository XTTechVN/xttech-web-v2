import type { DocumentItem } from '@/types';

export interface RuleActionContext {
  currentUserId: string;
  isManager: boolean; // có document:publish
  canApprove: boolean; // có document:approve
}

export interface RuleAvailableActions {
  canEdit: boolean;
  canDelete: boolean;
  canSubmit: boolean;
  canReview: boolean;
  canPublish: boolean;
  canReplace: boolean;
  canSuspend: boolean;
  canRepublish: boolean;
  canAcknowledge: boolean;
  canPublishCompany: boolean;
}

const isSameUser = (a?: string | null, b?: string | null): boolean =>
  Boolean(a) && Boolean(b) && String(a) === String(b);

// Quyết định các thao tác khả dụng theo trạng thái văn bản + vai trò người dùng (đồng bộ với backend)
export const getRuleActions = (doc: DocumentItem, ctx: RuleActionContext): RuleAvailableActions => {
  const isCreator = isSameUser(doc.createdById, ctx.currentUserId);
  const isApprover = isSameUser(doc.approverId, ctx.currentUserId);

  const isDraft = doc.status === 'draft';
  const isPending = doc.status === 'pending';
  const isApproved = doc.status === 'approved';
  const isPublished = doc.status === 'published';
  const isSuspended = doc.status === 'suspended';

  const isUnapproved = isDraft || isPending;

  return {
    // Đang tạm ngừng thì chỉ người có document:publish được sửa
    canEdit: (isDraft && (isCreator || ctx.isManager)) || (isSuspended && ctx.isManager),
    canDelete: (isDraft && isCreator) || (ctx.isManager && (isUnapproved || ctx.isManager)),
    canSubmit: isDraft && (isCreator || ctx.isManager),
    canReview: isPending && ctx.canApprove && !isCreator && isApprover,
    canPublish: (isApproved || isDraft || isPending) && ctx.isManager,
    canReplace: isPublished && ctx.isManager,
    canSuspend: isPublished && ctx.isManager,
    canRepublish: isSuspended && ctx.isManager,
    canAcknowledge:
      !isSuspended && doc.canAcknowledge !== undefined
        ? doc.canAcknowledge
        : isPublished && Boolean(doc.requiresAcknowledgement) && doc.isAcknowledged === false && !isCreator,
    canPublishCompany: ctx.isManager,
  };
};
