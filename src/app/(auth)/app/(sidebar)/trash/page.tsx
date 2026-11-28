'use client';

import { useCallback, useState } from 'react';
import { ConfirmDelete, PageHeading, TabState } from '@/components-remake';
import { AccessDenied } from '@/components/access-denied';
import { ContextPanel } from '@/components/context-panel';
import { useCan } from '@/hooks';
import type { TrashItem } from '@/types';
import { TrashBreadcrumb } from './_components/trash-breadcrumb';
import { TrashDrawer } from './_components/trash-drawer';
import { TrashList } from './_components/trash-list';
import { TrashToolbar } from './_components/trash-toolbar';
import { useTrashActions } from './_hooks/use-trash-actions';
import { useTrashExplorer } from './_hooks/use-trash-explorer';
import { itemKey, itemName } from './_utils/trash-helpers';
import { buildTrashMenu } from './_utils/trash-menu';

interface Menu {
  x: number;
  y: number;
  targets: TrashItem[] | null;
}

const CONFIRM_TITLE = { empty: 'Dọn sạch thùng rác', restore: 'Khôi phục', purge: 'Xóa vĩnh viễn' } as const;

// Thùng rác tài liệu: duyệt theo cây thư mục, chọn nhiều, khôi phục / xóa vĩnh viễn hàng loạt, menu chuột phải.
// Chỉ cần quyền xem thùng rác; Backend kiểm chủ sở hữu hoặc quản trị cho từng thao tác nên giao diện không đòi mã quyền khôi phục/xóa.
export default function TrashPage() {
  const { can, isReady } = useCan();
  const ex = useTrashExplorer();
  const { selection } = ex;
  const [detailKey, setDetailKey] = useState<string | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const dismissMenu = useCallback(() => {
    const open = menu !== null;
    if (open) setMenu(null);
    return open;
  }, [menu]);

  const act = useTrashActions({
    selectedItems: ex.selectedItems,
    orderedKeys: ex.orderedKeys,
    selectAll: selection.selectAll,
    clearSelection: selection.clearSelection,
    openFolder: ex.setFolderId,
    blocked: !!detailKey,
    onEscape: dismissMenu,
  });

  if (!isReady) return null;
  if (!can('trash:read')) return <AccessDenied />;

  const detail = ex.rows.find((i) => itemKey(i) === detailKey) ?? null;
  const atRoot = ex.folderId === null;
  const openMenu = (i: TrashItem, x: number, y: number) => {
    const keys = selection.handleContextMenuSelect(i.itemType, i.id);
    const targets = ex.rows.filter((r) => keys.has(itemKey(r)));
    setMenu({ x, y, targets: targets.length > 0 ? targets : [i] });
  };
  const built = menu
    ? buildTrashMenu({
        targets: menu.targets,
        rowCount: ex.rows.length,
        selectedCount: ex.selectedItems.length,
        canEmpty: atRoot,
        onOpenFolder: (i) => ex.setFolderId(i.id),
        onDetail: (i) => setDetailKey(itemKey(i)),
        onRestore: act.askRestore,
        onPurge: act.askPurge,
        onSelectAll: () => selection.selectAll(ex.orderedKeys),
        onClearSelection: selection.clearSelection,
        onEmpty: act.askEmpty,
      })
    : { items: [] };

  const c = act.confirm;
  const first = c?.items[0];
  const subject =
    c && c.items.length === 1 && first ? (
      <strong className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{itemName(first)}</strong>
    ) : (
      `${c?.items.length ?? 0} mục đã chọn`
    );
  let confirmBody: React.ReactNode = null;
  if (c?.kind === 'empty') confirmBody = `Xóa vĩnh viễn toàn bộ ${ex.totalAtRoot} mục trong thùng rác?`;
  else if (c?.kind === 'purge') confirmBody = <>Xóa vĩnh viễn {subject}?</>;
  else if (c?.kind === 'restore') confirmBody = <>Khôi phục {subject}?</>;

  return (
    <div className="p-4 font-body md:p-6 [&_h1]:font-heading [&_h2]:font-heading [&_h3]:font-heading">
      <PageHeading title="Thùng rác" description="Mục đã xóa sẽ tự mất sau một thời gian." />
      <TrashBreadcrumb trail={ex.breadcrumbs} onGoRoot={() => ex.setFolderId(null)} onGoTo={ex.setFolderId} onBack={ex.goBack} />
      <TrashToolbar
        search={ex.search}
        onSearch={ex.setSearch}
        typeFilter={ex.typeFilter}
        onType={ex.setTypeFilter}
        selectedCount={ex.selectedItems.length}
        onClearSelection={selection.clearSelection}
        onRestoreSelected={() => act.askRestore(ex.selectedItems)}
        onPurgeSelected={() => act.askPurge(ex.selectedItems)}
        canEmpty={atRoot && ex.totalAtRoot > 0}
        onEmpty={act.askEmpty}
        busy={act.run.isPending}
      />

      <div
        className="min-h-48"
        onContextMenu={(e) => {
          e.preventDefault();
          setMenu({ x: e.clientX, y: e.clientY, targets: null });
        }}
      >
        <TabState
          loading={ex.loading}
          error={ex.error}
          onRetry={ex.refetch}
          empty={ex.rows.length === 0}
          emptyText={ex.filtered ? 'Không có mục nào khớp bộ lọc.' : atRoot ? 'Thùng rác trống.' : 'Thư mục này không có mục nào.'}
        >
          <TrashList
            rows={ex.rows}
            selected={selection.selectedItemKeys}
            onToggle={(i) => selection.toggleSelectItem(i.itemType, i.id)}
            onToggleAll={() => (ex.selectedItems.length === ex.rows.length ? selection.clearSelection() : selection.selectAll(ex.orderedKeys))}
            onOpenFolder={(i) => ex.setFolderId(i.id)}
            onMenu={openMenu}
          />
        </TabState>
      </div>

      <ContextPanel open={!!menu} x={menu?.x ?? 0} y={menu?.y ?? 0} title={built.title} items={built.items} onClose={closeMenu} />
      <TrashDrawer
        item={detail}
        restoring={act.run.isPending}
        onClose={() => setDetailKey(null)}
        onRestore={(i) => {
          setDetailKey(null);
          act.askRestore([i]);
        }}
        onPurge={(i) => {
          setDetailKey(null);
          act.askPurge([i]);
        }}
      />
      <ConfirmDelete
        isOpen={!!c}
        title={c ? CONFIRM_TITLE[c.kind] : ''}
        pending={act.run.isPending}
        confirmLabel={c ? CONFIRM_TITLE[c.kind] : undefined}
        warning={c?.kind === 'restore' ? '' : undefined}
        onClose={() => act.setConfirm(null)}
        onConfirm={() => c && act.run.mutate(c)}
      >
        {confirmBody}
      </ConfirmDelete>
    </div>
  );
}
