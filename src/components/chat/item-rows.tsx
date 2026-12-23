'use client';

import { useState } from 'react';
import { List } from 'lucide-react';
import { Badge } from '@/components';
import { Drawer, DrawerBody, DrawerHeader } from '@/components-remake';
import type { ChatItemRow } from '@/types';

type BadgeTone = 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

// Trạng thái chỉ lưu dạng nhãn tiếng Việt lúc gửi, nên chọn màu theo từ khóa trong nhãn
export const toneOfStatus = (label: string): BadgeTone => {
  const t = label.toLowerCase();
  if (/từ chối|hủy|vắng|không xác định/.test(t)) return 'danger';
  if (/chờ|muộn|sớm|thiếu|nửa/.test(t)) return 'warning';
  if (/đã duyệt|đúng|ban hành|đủ|tăng ca/.test(t)) return 'success';
  return 'default';
};

// Ngăn là portal nhưng sự kiện React vẫn nổi bọt tới bong bóng tin: chặn để không kích hoạt bấm giữ / vuốt trả lời
const stop = (e: React.SyntheticEvent) => e.stopPropagation();

/** Nút "Xem tất cả" và ngăn liệt kê các dòng của thẻ; đặt ngoài liên kết của thẻ */
export function ItemRows({ title, summary, rows }: { title: string; summary?: string; rows: ChatItemRow[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div onClick={stop} onMouseDown={stop} onContextMenu={stop} onTouchStart={stop} onTouchMove={stop} onTouchEnd={stop} onTouchCancel={stop}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-control border border-slate-200 bg-white px-3 text-sm font-medium text-primary active:bg-slate-50 md:min-h-10 md:hover:border-slate-300"
      >
        <List size={14} aria-hidden /> Xem tất cả ({rows.length})
      </button>
      <Drawer isOpen={open} onClose={() => setOpen(false)} label={title}>
        <DrawerHeader compact title={title} onClose={() => setOpen(false)} />
        <DrawerBody>
          {summary && <p className="mb-2 text-xs text-slate-500">{summary}</p>}
          <ul className="divide-y divide-slate-100">
            {rows.map((row, i) => (
              <li key={i} className="flex items-start gap-3 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium tabular-nums text-slate-900">{row.label}</span>
                  <span className="block text-xs tabular-nums text-slate-600">{row.detail}</span>
                </span>
                {row.status && (
                  <Badge variant={toneOfStatus(row.status)} size="sm">
                    {row.status}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        </DrawerBody>
      </Drawer>
    </div>
  );
}
