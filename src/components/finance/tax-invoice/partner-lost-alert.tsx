import React from 'react';
import { Alert } from '@/components';

/** Hóa đơn đang sửa sắp mất liên kết đối tác */
export function PartnerLostAlert() {
  return (
    <Alert variant="warning" title="Hóa đơn chưa gắn đối tác">
      Mã số thuế trên hóa đơn không khớp đối tác nào trong danh mục. Chọn lại đối tác trước khi lưu, nếu không hóa đơn sẽ mất liên kết và không đối chiếu được.
    </Alert>
  );
}
