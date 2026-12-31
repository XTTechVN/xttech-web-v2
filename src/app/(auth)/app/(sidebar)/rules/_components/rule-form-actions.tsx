'use client';

import { Button } from '@/components-remake';
import type { RuleSaveActionMode } from '../_hooks/use-rule-save';

interface Props {
  isManager: boolean;
  isSuspended: boolean;
  isSaving: boolean;
  activeMode?: RuleSaveActionMode;
  /** Chưa tải được nội dung cũ thì khóa mọi nút lưu */
  isLocked: boolean;
  onPick: (mode: RuleSaveActionMode) => void;
}

// Thanh nút lưu của form (cố định đáy trên điện thoại); mỗi nút là submit kèm chế độ lưu
export function RuleFormActions({ isManager, isSuspended, isSaving, activeMode, isLocked, onPick }: Props) {
  const submitProps = (mode: RuleSaveActionMode) => ({
    type: 'submit' as const,
    className: 'flex-1 lg:flex-none',
    disabled: isSaving || isLocked,
    loading: isSaving && activeMode === mode,
    onClick: () => onPick(mode),
  });

  return (
    <div className="sticky bottom-0 z-10 -mx-4 flex gap-3 border-t border-slate-200 bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:mx-0 lg:flex-col-reverse lg:rounded-block lg:border lg:border-slate-200 lg:p-4">
      {isSuspended ? (
        <Button {...submitProps('revise')}>Lưu thay đổi</Button>
      ) : (
        <>
          <Button {...submitProps('draft')} variant="outline">
            Lưu nháp
          </Button>
          <Button {...submitProps('submit')} variant={isManager ? 'outline' : 'primary'}>
            Gửi duyệt
          </Button>
          {isManager && <Button {...submitProps('publish_now')}>Ban hành ngay</Button>}
        </>
      )}
    </div>
  );
}
