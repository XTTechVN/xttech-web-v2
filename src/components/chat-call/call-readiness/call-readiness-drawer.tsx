'use client';

import { Button, Drawer, DrawerBody, DrawerHeader, Tag } from '@/components-remake';
import type { CallReadiness, CallSettingsTarget } from '@/types';
import { NativeCall } from '@/utils/native-call';
import { requestNotificationPermission } from './call-permissions';
import { AUTO_START_BRANDS, AUTO_START_DESCRIPTION, AUTO_START_TITLE, READINESS_ITEMS, XIAOMI_BRANDS, XIAOMI_HINT } from './call-readiness.constants';

interface RowProps {
  title: string;
  description: string;
  target: CallSettingsTarget;
  /** Bỏ trống khi không đọc được trạng thái */
  passed?: boolean;
  popup?: boolean;
  hint?: string;
}

function ReadinessRow({ title, description, target, passed, popup, hint }: RowProps) {
  const allow = async () => {
    // Thông báo: hỏi bằng hộp thoại trước, hệ thống không hỏi nữa thì mới mở Cài đặt
    if (target === 'notifications' && passed === false && (await requestNotificationPermission())) return;
    await NativeCall.openCallSettings(target);
  };
  const actionLabel = popup && passed === false ? 'Cho phép' : 'Mở cài đặt';

  return (
    <li className="flex flex-col gap-2 border-b border-slate-100 py-3 last:border-0">
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 text-sm font-medium text-slate-900">{title}</h3>
        {passed !== undefined && <Tag tone={passed ? 'green' : 'red'} className="flex-none">{passed ? 'Đạt' : 'Chưa đạt'}</Tag>}
      </div>
      <p className="text-sm text-slate-600">{description}</p>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
      <Button
        variant={passed === false ? 'primary' : 'outline'}
        className="self-start"
        aria-label={`${actionLabel}: ${title}`}
        onClick={() => void allow()}
      >
        {actionLabel}
      </Button>
    </li>
  );
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  readiness: CallReadiness;
}

export function CallReadinessDrawer({ isOpen, onClose, readiness }: Props) {
  const manufacturer = readiness.manufacturer.toLowerCase();
  const hasAutoStart = AUTO_START_BRANDS.some((brand) => manufacturer.includes(brand));
  const isXiaomi = XIAOMI_BRANDS.some((brand) => manufacturer.includes(brand));

  return (
    <Drawer isOpen={isOpen} onClose={onClose} label="Kiểm tra nhận cuộc gọi">
      <DrawerHeader compact title="Kiểm tra nhận cuộc gọi" onClose={onClose} />
      <DrawerBody>
        <ul>
          {/* APK cũ không trả một số mục: ẩn dòng đó */}
          {READINESS_ITEMS.filter((item) => readiness[item.key] !== undefined).map((item) => (
            <ReadinessRow key={item.key} title={item.title} description={item.description} target={item.target} passed={readiness[item.key]} popup={item.popup} />
          ))}
          {hasAutoStart && (
            <ReadinessRow title={AUTO_START_TITLE} description={AUTO_START_DESCRIPTION} target="autoStart" hint={isXiaomi ? XIAOMI_HINT : undefined} />
          )}
        </ul>
      </DrawerBody>
    </Drawer>
  );
}
