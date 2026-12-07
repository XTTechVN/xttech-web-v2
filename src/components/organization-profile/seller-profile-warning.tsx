'use client';

import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { ORG_PROFILE_PATH } from '@/config';
import { useCan } from '@/hooks';
import { cn } from '@/utils/cn';

interface SellerProfileWarningProps {
  /** Hệ quả cụ thể ở màn hình đang mở */
  message: string;
  className?: string;
}

// Cảnh báo hồ sơ doanh nghiệp chưa có tên pháp nhân; chỉ người xem được hồ sơ mới thấy liên kết thiết lập
export function SellerProfileWarning({ message, className }: SellerProfileWarningProps) {
  const { can } = useCan();

  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-2 rounded-control border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800',
        className,
      )}
    >
      <AlertTriangle size={14} className="mt-px shrink-0 text-amber-600" aria-hidden="true" />
      <p>
        Chưa thiết lập thông tin doanh nghiệp (thiếu tên pháp nhân). {message}{' '}
        {can('org_profile:read') ? (
          <Link href={ORG_PROFILE_PATH} className="font-semibold underline">
            Mở trang Thông tin doanh nghiệp
          </Link>
        ) : (
          'Hãy liên hệ quản trị viên để bổ sung.'
        )}
      </p>
    </div>
  );
}
