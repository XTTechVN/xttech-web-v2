import type { AccessoryDeleteImpactItem } from '@/types';

// Phụ kiện đang vướng và các combo chứa nó
export function DeleteImpactList({ items }: { items: AccessoryDeleteImpactItem[] }) {
  return (
    <ul className="mt-2 flex max-h-64 flex-col gap-2 overflow-y-auto">
      {items.map((item) => (
        <li key={item.accessoryId} className="rounded-control bg-red-50 p-2 text-xs text-red-700 [overflow-wrap:anywhere]">
          <p className="font-semibold">
            {item.accessoryName}
            {item.accessoryCode ? ` (${item.accessoryCode})` : ''}
          </p>
          <ul className="mt-1 list-disc pl-4">
            {item.combos.map((c) => (
              <li key={c.id}>
                {c.name} ({c.code}) - {c.brandName ?? 'Không gắn hãng'} - {c.isActive ? 'Đang dùng' : 'Ngừng dùng'}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}
