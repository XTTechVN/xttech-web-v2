'use client';

import { Button } from './button';
import { Modal } from '@/components';

interface Props {
  isOpen: boolean;
  title: string;
  /** Nội dung xác nhận; nên in đậm tên đối tượng bị xóa */
  children: React.ReactNode;
  pending: boolean;
  /** Chỉ khóa nút xác nhận (vd đang kiểm tra trước khi xóa); nút Hủy vẫn bấm được */
  confirmLoading?: boolean;
  /** Khóa hẳn nút xác nhận, vd chưa gõ đúng tên đối tượng */
  confirmDisabled?: boolean;
  /** Mặc định 'Xác nhận xóa'; đổi khi hành động không phải xóa */
  confirmLabel?: string;
  /** Mặc định cảnh báo không hoàn tác; truyền chuỗi rỗng để bỏ */
  warning?: string;
  /** Màu nút xác nhận; 'primary' cho hành động không phá hủy (ghi sổ, khóa kỳ, khởi tạo) */
  tone?: 'danger' | 'primary';
  onClose: () => void;
  onConfirm: () => void;
  /** Lớp thêm cho vùng phủ, ví dụ nâng z-index khi mở từ drawer con */
  containerClassName?: string;
}

/** Hộp xác nhận ngắn dùng chung; hành động phá hủy luôn đi qua đây */
export function ConfirmDelete({ isOpen, title, children, pending, confirmLoading, confirmDisabled, confirmLabel = 'Xác nhận xóa', warning = 'Hành động này không thể hoàn tác.', tone = 'danger', onClose, onConfirm, containerClassName }: Props) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} className="m-2 w-full max-w-md" containerClassName={containerClassName}>
      <div className="py-2 text-sm leading-relaxed text-slate-600">{children}{warning && ` ${warning}`}</div>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" onClick={onClose} disabled={pending}>
          Hủy
        </Button>
        <Button variant={tone} loading={pending || confirmLoading} disabled={confirmDisabled} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
